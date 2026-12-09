<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Masukan Pusat Bantuan KasirKopi</title>
</head>
<body style="margin:0;padding:24px;background-color:#F6F1EA;font-family:Arial,Helvetica,sans-serif;color:#1A110B;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5D9CA;border-radius:14px;overflow:hidden;">
        <tr>
            <td style="background:#FAF1E6;border-bottom:1px solid #E5D9CA;padding:20px 24px;">
                <div style="font-size:12px;font-weight:bold;color:#8B5A2B;text-transform:uppercase;letter-spacing:0.06em;">
                    Pusat Bantuan KasirKopi
                </div>
                <div style="font-size:18px;font-weight:bold;color:#1A110B;margin-top:4px;">
                    {{ $feedback->subject }}
                </div>
            </td>
        </tr>
        <tr>
            <td style="padding:20px 24px;font-size:14px;line-height:1.6;">
                <table width="100%" cellpadding="6" cellspacing="0" style="background:#FCF9F5;border:1px solid #EFE6DC;border-radius:10px;font-size:13px;margin-bottom:16px;">
                    <tr>
                        <td style="color:#7A6250;width:140px;"><strong>Kategori</strong></td>
                        <td style="color:#1A110B;">{{ $feedback->categoryLabel() }}</td>
                    </tr>
                    <tr>
                        <td style="color:#7A6250;"><strong>Outlet</strong></td>
                        <td style="color:#1A110B;">{{ $feedback->outlet?->name ?? '-' }} (Paket {{ ucfirst((string) ($feedback->outlet?->subscription_plan ?? 'pemula')) }})</td>
                    </tr>
                    <tr>
                        <td style="color:#7A6250;"><strong>Pengirim</strong></td>
                        <td style="color:#1A110B;">{{ $feedback->user?->name ?? '-' }} ({{ $feedback->user?->email ?? '-' }})</td>
                    </tr>
                    @if($feedback->contact_phone)
                    <tr>
                        <td style="color:#7A6250;"><strong>Nomor Kontak</strong></td>
                        <td style="color:#1A110B;">{{ $feedback->contact_phone }}</td>
                    </tr>
                    @endif
                </table>

                <div style="font-size:12px;font-weight:bold;color:#7A6250;text-transform:uppercase;margin-bottom:6px;">
                    Isi Pesan / Masukan
                </div>
                <div style="white-space:pre-line;background:#FFFFFF;border:1px solid #EFE6DC;border-radius:10px;padding:14px;color:#1A110B;">{{ $feedback->message }}</div>
            </td>
        </tr>
    </table>
</body>
</html>
