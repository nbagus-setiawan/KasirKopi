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
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Paket KasirKopi '.$this->planName.' Aktif — Silakan Login di Sini',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.subscription-activated',
            with: [
                'invoice' => $this->invoice,
                'planName' => $this->planName,
                'cycleLabel' => $this->cycleLabel,
                'expiresAtLabel' => $this->expiresAtLabel,
                'totalFormatted' => Money::format($this->invoice->total_amount),
                'loginUrl' => url('/masuk'),
            ],
        );
    }
}
