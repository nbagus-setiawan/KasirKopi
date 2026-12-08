<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Pembayaran Paket Belum Dapat Dikonfirmasi</title>
</head>
<body style="margin:0;padding:24px;background-color:#FAF6F1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#23140C;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #EAE0D5;border-radius:16px;overflow:hidden;">
        <tr>
            <td style="background:#23140C;padding:24px 28px;color:#FFFFFF;">
                <div style="font-size:18px;font-weight:800;letter-spacing:-0.01em;">KasirKopi</div>
                <div style="margin-top:6px;font-size:13px;color:#E6D3BF;">Pemberitahuan Status Pembayaran Paket</div>
            </td>
        </tr>
        <tr>
            <td style="padding:28px;">
                <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#23140C;">
                    Pembayaran Belum Dapat Dikonfirmasi
                </h1>
                <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#5E4A3A;">
                    Halo <strong>{{ $invoice->owner_name }}</strong>, bukti pembayaran untuk tagihan <strong>{{ $invoice->invoice_number }}</strong> ({{ $planName }} - {{ $cycleLabel }}) sebesar <strong>{{ $totalFormatted }}</strong> belum dapat kami konfirmasi.
                </p>

                <div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:12px;padding:14px 16px;margin-bottom:22px;">
                    <div style="font-size:12px;font-weight:700;color:#991B1B;text-transform:uppercase;letter-spacing:0.03em;">Alasan</div>
                    <div style="margin-top:4px;font-size:14px;font-weight:600;color:#7F1D1D;">{{ $reason }}</div>
                </div>

                <p style="margin:0 0 20px;font-size:13.5px;line-height:1.6;color:#5E4A3A;">
                    Silakan periksa kembali mutasi transfer Anda lalu unggah ulang bukti pembayaran yang sesuai.
                </p>

                <div style="text-align:center;margin:20px 0 16px;">
                    <a href="{{ $retryUrl }}" style="display:inline-block;background:#8B5A2B;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:13px 26px;border-radius:10px;">
                        Unggah Ulang Bukti Pembayaran
                    </a>
                </div>
            </td>
        </tr>
    </table>
</body>
</html>
