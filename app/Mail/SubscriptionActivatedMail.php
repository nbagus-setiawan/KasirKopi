<?php

namespace App\Mail;

use App\Models\SubscriptionInvoice;
use App\Support\Money;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SubscriptionActivatedMail extends Mailable
{
    use Queueable;
    use SerializesModels;

    public function __construct(
        public SubscriptionInvoice $invoice,
        public string $planName,
        public string $cycleLabel,
        public ?string $expiresAtLabel = null,
        public ?string $activationUrl = null,
    ) {}

    public function envelope(): Envelope
    {
        $suffix = $this->activationUrl
            ? 'Buat Password & Masuk Sekarang'
            : 'Silakan Login di Sini';

        return new Envelope(
            subject: 'Paket KasirKopi '.$this->planName.' Aktif — '.$suffix,
        );
    }

    public function content(): Content
    {
        $needsAccountSetup = ! empty($this->activationUrl);

        return new Content(
            view: 'emails.subscription-activated',
            with: [
                'invoice' => $this->invoice,
                'planName' => $this->planName,
                'cycleLabel' => $this->cycleLabel,
                'expiresAtLabel' => $this->expiresAtLabel,
                'totalFormatted' => Money::format($this->invoice->total_amount),
                'needsAccountSetup' => $needsAccountSetup,
                'actionUrl' => $needsAccountSetup ? $this->activationUrl : url('/masuk'),
                'actionLabel' => $needsAccountSetup ? 'Buat Password & Masuk ke Dashboard' : 'Silakan login di sini',
            ],
        );
    }
}
