<?php

namespace App\Support;

use DOMDocument;
use DOMElement;
use RuntimeException;

/**
 * Pure-PHP OOXML (.xlsx) reader tanpa ketergantungan ekstensi ext-zip.
 * Mendukung sharedStrings, inlineStr, angka numerik, dan file dari Excel/Sheets/LibreOffice/KasirKopi.
 */
class SimpleXlsxReader
{
    /**
     * Membaca lembar kerja pertama pada file .xlsx dan mengembalikan daftar baris.
     *
     * @return array<int, array<int, string>>
     */
    public function readFirstSheet(string $filePath): array
    {
        $binary = @file_get_contents($filePath);
        if ($binary === false || ! str_starts_with($binary, "PK\x03\x04")) {
            throw new RuntimeException('File Excel tidak valid atau rusak. Pastikan file berformat .xlsx asli.');
        }

        $entries = $this->extractZipEntries($binary);

        $sharedStrings = [];
        if (isset($entries['xl/sharedStrings.xml'])) {
            $sharedStrings = $this->parseSharedStrings($entries['xl/sharedStrings.xml']);
        }

        $sheetPath = $this->findFirstWorksheetPath($entries);
        if (! $sheetPath || ! isset($entries[$sheetPath])) {
            throw new RuntimeException('Lembar kerja di dalam file Excel tidak ditemukan.');
        }

        return $this->parseWorksheet($entries[$sheetPath], $sharedStrings);
    }

    /**
     * Mengekstrak entri file dari arsip ZIP menggunakan Central Directory (mendukung DEFLATE & Stored).
     *
     * @return array<string, string>
     */
    private function extractZipEntries(string $binary): array
    {
        $eocdPos = strrpos($binary, "PK\x05\x06");
        if ($eocdPos === false || strlen($binary) - $eocdPos < 22) {
            throw new RuntimeException('Struktur file Excel tidak lengkap. Simpan ulang file sebagai .xlsx.');
        }

        $eocd = unpack('Vsig/vdisk/vcdDisk/ventriesDisk/ventriesTotal/VcdSize/VcdOffset/vcommentLen', substr($binary, $eocdPos, 22));
        if (! is_array($eocd)) {
            throw new RuntimeException('Gagal membaca struktur file Excel.');
        }

        $offset = $eocd['cdOffset'];
        $cdEnd = $offset + $eocd['cdSize'];
        $files = [];

        while ($offset < $cdEnd && $offset + 46 <= strlen($binary)) {
            $header = unpack(
                'Vsig/vmadeBy/vver/vflags/vmethod/vmtime/vmdate/Vcrc/VcompSize/VuncompSize/vnameLen/vextraLen/vcommentLen/vdisk/vintAttr/VextAttr/VlocalOffset',
                substr($binary, $offset, 46)
            );

            if (! is_array($header) || $header['sig'] !== 0x02014B50) {
                break;
            }

            $name = substr($binary, $offset + 46, $header['nameLen']);
            $offset += 46 + $header['nameLen'] + $header['extraLen'] + $header['commentLen'];

            if (str_ends_with($name, '/')) {
                continue;
            }

            $localOffset = $header['localOffset'];
            if ($localOffset + 30 > strlen($binary)) {
                continue;
            }

            $local = unpack(
                'Vsig/vver/vflags/vmethod/vmtime/vmdate/Vcrc/VcompSize/VuncompSize/vnameLen/vextraLen',
                substr($binary, $localOffset, 30)
            );

            if (! is_array($local) || $local['sig'] !== 0x04034B50) {
                continue;
            }

            $dataStart = $localOffset + 30 + $local['nameLen'] + $local['extraLen'];
            $compressedData = substr($binary, $dataStart, $header['compSize']);

            if ($header['method'] === 0) {
                $files[$name] = $compressedData;
            } elseif ($header['method'] === 8) {
                $inflated = @gzinflate($compressedData);
                if ($inflated !== false) {
                    $files[$name] = $inflated;
                }
            }
        }

        return $files;
    }

    /**
     * @param  array<string, string>  $entries
     */
    private function findFirstWorksheetPath(array $entries): ?string
    {
        if (isset($entries['xl/worksheets/sheet1.xml'])) {
            return 'xl/worksheets/sheet1.xml';
        }

        foreach (array_keys($entries) as $name) {
            if (preg_match('#^xl/worksheets/sheet\d+\.xml$#i', $name)) {
                return $name;
            }
        }

        return null;
    }

    /**
     * @return array<int, string>
     */
    private function parseSharedStrings(string $xml): array
    {
        $dom = new DOMDocument;
        if (! @$dom->loadXML($xml, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING)) {
            return [];
        }

        $strings = [];
        $siNodes = $dom->getElementsByTagName('si');
        foreach ($siNodes as $si) {
            $text = '';
            $tNodes = $si->getElementsByTagName('t');
            foreach ($tNodes as $tNode) {
                $text .= $tNode->textContent;
            }
            $strings[] = $text;
        }

        return $strings;
    }

    /**
     * @param  array<int, string>  $sharedStrings
     * @return array<int, array<int, string>>
     */
    private function parseWorksheet(string $xml, array $sharedStrings): array
    {
        $dom = new DOMDocument;
        if (! @$dom->loadXML($xml, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING)) {
            throw new RuntimeException('Isi lembar kerja Excel tidak dapat dibaca.');
        }

        $rows = [];
        $rowNodes = $dom->getElementsByTagName('row');

        /** @var DOMElement $rowNode */
        foreach ($rowNodes as $rowNode) {
            $rowValues = [];
            $maxCol = -1;

            foreach ($rowNode->childNodes as $cellNode) {
                if (! $cellNode instanceof DOMElement || $cellNode->localName !== 'c') {
                    continue;
                }

                $ref = $cellNode->getAttribute('r');
                $colIdx = $ref !== ''
                    ? $this->columnIndexFromCellRef($ref)
                    : ($maxCol + 1);

                $type = $cellNode->getAttribute('t');
                $value = $this->extractCellValue($cellNode, $type, $sharedStrings);

                $rowValues[$colIdx] = trim($value);
                if ($colIdx > $maxCol) {
                    $maxCol = $colIdx;
                }
            }

            if ($maxCol < 0) {
                continue;
            }

            $normalized = [];
            $hasContent = false;
            for ($i = 0; $i <= $maxCol; $i++) {
                $val = $rowValues[$i] ?? '';
                if ($val !== '') {
                    $hasContent = true;
                }
                $normalized[] = $val;
            }

            if ($hasContent) {
                $rows[] = $normalized;
            }
        }

        return $rows;
    }

    /**
     * @param  array<int, string>  $sharedStrings
     */
    private function extractCellValue(DOMElement $cellNode, string $type, array $sharedStrings): string
    {
        if ($type === 'inlineStr') {
            $text = '';
            foreach ($cellNode->getElementsByTagName('t') as $tNode) {
                $text .= $tNode->textContent;
            }

            return $text;
        }

        $vNodes = $cellNode->getElementsByTagName('v');
        if ($vNodes->length === 0) {
            return '';
        }

        $raw = (string) $vNodes->item(0)?->textContent;

        if ($type === 's') {
            $idx = (int) $raw;

            return $sharedStrings[$idx] ?? '';
        }

        if ($type === 'b') {
            return $raw === '1' ? 'Ya' : 'Tidak';
        }

        return $raw;
    }

    private function columnIndexFromCellRef(string $ref): int
    {
        if (! preg_match('/^([A-Z]+)/i', $ref, $match)) {
            return 0;
        }

        $letters = strtoupper($match[1]);
        $index = 0;
        $len = strlen($letters);
        for ($i = 0; $i < $len; $i++) {
            $index = $index * 26 + (ord($letters[$i]) - ord('A') + 1);
        }

        return max(0, $index - 1);
    }
}
