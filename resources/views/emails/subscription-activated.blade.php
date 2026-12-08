<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Paket KasirKopi Aktif</title>
</head>
<body style="margin:0;padding:24px;background-color:#FAF6F1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#23140C;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #EAE0D5;border-radius:16px;overflow:hidden;">
        <tr>
            <td style="background:#1E140E;padding:24px 28px;color:#FFFFFF;">
                <div style="font-size:18px;font-weight:800;letter-spacing:-0.01em;">KasirKopi</div>
                <div style="margin-top:6px;font-size:13px;color:#E6D3BF;">Konfirmasi Aktivasi Paket Langganan</div>
            </td>
        </tr>
        <tr>
            <td style="padding:28px;">
                <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#23140C;">
                    Pembayaran Dikonfirmasi, Paket {{ $planName }} Sudah Aktif
                </h1>
                <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#5E4A3A;">
                    Halo <strong>{{ $invoice->owner_name }}</strong>, pembayaran paket untuk kedai <strong>{{ $invoice->outlet_name }}</strong> telah kami konfirmasi.
                    @if ($needsAccountSetup)
                        Klik tombol di bawah untuk membuat password dan PIN akun Anda, lalu langsung masuk ke Dashboard KasirKopi.
                    @else
                        Paket outlet Anda sudah aktif dan siap digunakan sekarang.
                    @endif
                </p>

                <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#FCF8F3;border:1px solid #EFE5D8;border-radius:12px;padding:14px 16px;font-size:13px;margin-bottom:22px;">
                    <tr>
                        <td style="padding:5px 0;color:#7A6453;">No. Invoice</td>
                        <td align="right" style="padding:5px 0;font-weight:700;color:#23140C;">{{ $invoice->invoice_number }}</td>
                    </tr>
                    <tr>
                        <td style="padding:5px 0;color:#7A6453;">Paket &amp; Durasi</td>
                        <td align="right" style="padding:5px 0;font-weight:700;color:#23140C;">{{ $planName }} ({{ $cycleLabel }})</td>
                    </tr>
                    <tr>
                        <td style="padding:5px 0;color:#7A6453;">Total Pembayaran</td>
                        <td align="right" style="padding:5px 0;font-weight:700;color:#7C4D25;">{{ $totalFormatted }}</td>
                    </tr>
                    @if ($expiresAtLabel)
                    <tr>
                        <td style="padding:5px 0;color:#7A6453;">Aktif Hingga</td>
                        <td align="right" style="padding:5px 0;font-weight:700;color:#15803D;">{{ $expiresAtLabel }}</td>
                    </tr>
                    @endif
                </table>

                <div style="text-align:center;margin:24px 0 18px;">
                    <a href="{{ $actionUrl }}" style="display:inline-block;background:#8B5A2B;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;padding:13px 26px;border-radius:10px;">
                        {{ $actionLabel }}
                    </a>
                </div>

                <p style="margin:0;font-size:12px;line-height:1.6;color:#7A6453;text-align:center;word-break:break-all;">
                    Atau buka tautan berikut di browser Anda: {{ $actionUrl }}
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
