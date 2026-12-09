<?php

namespace App\Support;

/**
 * Pure-PHP OOXML (.xlsx) generator tanpa ketergantungan ekstensi ext-zip.
 * Mendukung multi-sheet, header bergaya rapi, angka numerik asli, dan teks UTF-8.
 */
class SimpleXlsxWriter
{
    /**
     * @param  array<int, array{name: string, headers: array<int, string>, rows: array<int, array<int, string|int|float|null>>}>  $sheets
     */
    public function build(array $sheets): string
    {
        if (count($sheets) === 0) {
            $sheets = [['name' => 'Data', 'headers' => ['Info'], 'rows' => [['Tidak ada data']]]];
        }

        $files = [
            '[Content_Types].xml' => $this->contentTypesXml(count($sheets)),
            '_rels/.rels' => $this->rootRelsXml(),
            'xl/workbook.xml' => $this->workbookXml($sheets),
            'xl/_rels/workbook.xml.rels' => $this->workbookRelsXml(count($sheets)),
            'xl/styles.xml' => $this->stylesXml(),
        ];

        foreach ($sheets as $index => $sheet) {
            $sheetNo = $index + 1;
            $files["xl/worksheets/sheet{$sheetNo}.xml"] = $this->worksheetXml(
                $sheet['headers'],
                $sheet['rows']
            );
        }

        return $this->createZipArchive($files);
    }

    private function contentTypesXml(int $sheetCount): string
    {
        $overrides = '';
        for ($i = 1; $i <= $sheetCount; $i++) {
            $overrides .= '<Override PartName="/xl/worksheets/sheet'.$i.'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
        }

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            .'<Default Extension="xml" ContentType="application/xml"/>'
            .'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            .'<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
            .$overrides
            .'</Types>';
    }

    private function rootRelsXml(): string
    {
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            .'</Relationships>';
    }

    /**
     * @param  array<int, array{name: string, headers: array<int, string>, rows: array<int, array<int, string|int|float|null>>}>  $sheets
     */
    private function workbookXml(array $sheets): string
    {
        $sheetNodes = '';
        foreach ($sheets as $index => $sheet) {
            $id = $index + 1;
            $safeName = $this->sanitizeSheetName($sheet['name'] ?? "Sheet{$id}");
            $sheetNodes .= '<sheet name="'.$this->xmlEscape($safeName).'" sheetId="'.$id.'" r:id="rId'.$id.'"/>';
        }

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
            .'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            .'<sheets>'.$sheetNodes.'</sheets>'
            .'</workbook>';
    }

    private function workbookRelsXml(int $sheetCount): string
    {
        $rels = '';
        for ($i = 1; $i <= $sheetCount; $i++) {
            $rels .= '<Relationship Id="rId'.$i.'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'.$i.'.xml"/>';
        }
        $styleRelId = $sheetCount + 1;
        $rels .= '<Relationship Id="rId'.$styleRelId.'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .$rels
            .'</Relationships>';
    }

    private function stylesXml(): string
    {
        // Style 0: default body, Style 1: bold warm coffee header, Style 2: integer currency/number format #,##0
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            .'<numFmts count="1">'
            .'<numFmt numFmtId="164" formatCode="#,##0"/>'
            .'</numFmts>'
            .'<fonts count="2">'
            .'<font><sz val="11"/><color rgb="FF1A110B"/><name val="Calibri"/></font>'
            .'<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
            .'</fonts>'
            .'<fills count="3">'
            .'<fill><patternFill patternType="none"/></fill>'
            .'<fill><patternFill patternType="gray125"/></fill>'
            .'<fill><patternFill patternType="solid"><fgColor rgb="FF8B5A2B"/><bgColor indexed="64"/></patternFill></fill>'
            .'</fills>'
            .'<borders count="2">'
            .'<border><left/><right/><top/><bottom/><diagonal/></border>'
            .'<border>'
            .'<left style="thin"><color rgb="FFE5D9CA"/></left>'
            .'<right style="thin"><color rgb="FFE5D9CA"/></right>'
            .'<top style="thin"><color rgb="FFE5D9CA"/></top>'
            .'<bottom style="thin"><color rgb="FFE5D9CA"/></bottom>'
            .'<diagonal/>'
            .'</border>'
            .'</borders>'
            .'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
            .'<cellXfs count="3">'
            .'<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>'
            .'<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>'
            .'<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>'
            .'</cellXfs>'
            .'</styleSheet>';
    }

    /**
     * @param  array<int, string>  $headers
     * @param  array<int, array<int, string|int|float|null>>  $rows
     */
    private function worksheetXml(array $headers, array $rows): string
    {
        $colCount = count($headers);
        $colWidths = array_fill(0, max(1, $colCount), 14);

        foreach ($headers as $cIdx => $header) {
            $colWidths[$cIdx] = max($colWidths[$cIdx], min(44, mb_strlen((string) $header) + 6));
        }

        foreach ($rows as $row) {
            foreach ($row as $cIdx => $val) {
                $len = mb_strlen((string) ($val ?? ''));
                $colWidths[$cIdx] = max($colWidths[$cIdx] ?? 14, min(46, $len + 4));
            }
        }

        $colsXml = '<cols>';
        foreach ($colWidths as $cIdx => $width) {
            $colNum = $cIdx + 1;
            $colsXml .= '<col min="'.$colNum.'" max="'.$colNum.'" width="'.$width.'" customWidth="1"/>';
        }
        $colsXml .= '</cols>';

        $sheetData = '<sheetData>';

        // Baris 1: Header
        $sheetData .= '<row r="1" ht="24" customHeight="1">';
        foreach ($headers as $cIdx => $header) {
            $ref = $this->columnLetter($cIdx).'1';
            $sheetData .= '<c r="'.$ref.'" t="inlineStr" s="1"><is><t>'.$this->xmlEscape((string) $header).'</t></is></c>';
        }
        $sheetData .= '</row>';

        // Baris Data
        $rowNum = 2;
        foreach ($rows as $row) {
            $sheetData .= '<row r="'.$rowNum.'">';
            foreach ($row as $cIdx => $val) {
                $ref = $this->columnLetter($cIdx).$rowNum;
                if (is_int($val) || is_float($val)) {
                    $sheetData .= '<c r="'.$ref.'" t="n" s="2"><v>'.$val.'</v></c>';
                } else {
                    $text = $this->guardFormulaText((string) ($val ?? ''));
                    $sheetData .= '<c r="'.$ref.'" t="inlineStr" s="0"><is><t>'.$this->xmlEscape($text).'</t></is></c>';
                }
            }
            $sheetData .= '</row>';
            $rowNum++;
        }

        $sheetData .= '</sheetData>';

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            .$colsXml
            .$sheetData
            .'</worksheet>';
    }

    private function columnLetter(int $index): string
    {
        $letter = '';
        $num = $index + 1;
        while ($num > 0) {
            $mod = ($num - 1) % 26;
            $letter = chr(65 + $mod).$letter;
            $num = intdiv($num - $mod, 26);
        }

        return $letter;
    }

    private function sanitizeSheetName(string $name): string
    {
        $clean = preg_replace('/[\\\\\/\?\*\[\]\:]/', ' ', trim($name)) ?: 'Data';

        return mb_substr($clean, 0, 31);
    }

    private function guardFormulaText(string $text): string
    {
        if ($text !== '' && in_array($text[0], ['=', '+', '-', '@'], true)) {
            return "'".$text;
        }

        return $text;
    }

    private function xmlEscape(string $value): string
    {
        // Bersihkan karakter kontrol XML yang tidak valid
        $clean = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', $value) ?? '';

        return htmlspecialchars($clean, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }

    /**
     * Membangun arsip ZIP standar (DEFLATE + CRC32) secara murni di PHP.
     *
     * @param  array<string, string>  $files
     */
    private function createZipArchive(array $files): string
    {
        $body = '';
        $centralDir = '';
        $offset = 0;
        $count = 0;

        foreach ($files as $path => $content) {
            $crc = crc32($content) & 0xFFFFFFFF;
            $uncompressedSize = strlen($content);
            $compressed = gzdeflate($content, 6);
            $compressedSize = strlen($compressed);
            $nameLength = strlen($path);

            // Local File Header
            $localHeader = pack(
                'VvvvvvVVVvv',
                0x04034B50, // signature
                20,         // version needed (2.0)
                0,          // general purpose bit flag
                8,          // compression method: DEFLATE
                0,          // last mod time
                0,          // last mod date
                $crc,
                $compressedSize,
                $uncompressedSize,
                $nameLength,
                0           // extra field length
            );

            $body .= $localHeader.$path.$compressed;

            // Central Directory Header
            $centralDir .= pack(
                'VvvvvvvVVVvvvvvVV',
                0x02014B50, // signature
                20,         // version made by
                20,         // version needed
                0,          // flags
                8,          // compression method: DEFLATE
                0,          // mod time
                0,          // mod date
                $crc,
                $compressedSize,
                $uncompressedSize,
                $nameLength,
                0,          // extra length
                0,          // comment length
                0,          // disk number start
                0,          // internal file attributes
                0,          // external file attributes
                $offset     // relative offset of local header
            ).$path;

            $offset = strlen($body);
            $count++;
        }

        $centralDirSize = strlen($centralDir);

        // End of Central Directory Record
        $eocd = pack(
            'VvvvvVVv',
            0x06054B50,      // signature
            0,               // number of this disk
            0,               // disk where central dir starts
            $count,          // entries on this disk
            $count,          // total entries
            $centralDirSize, // size of central dir
            $offset,         // offset of start of central dir
            0                // comment length
        );

        return $body.$centralDir.$eocd;
    }
}
