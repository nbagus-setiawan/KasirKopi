<?php

namespace App\Mail;

use App\Models\SubscriptionInvoice;
use App\Support\Money;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SubscriptionRejectedMail extends Mailable
{
    use Queueable;
    use SerializesModels;

    public function __construct(
        public SubscriptionInvoice $invoice,
        public string $planName,
        public string $cycleLabel,
        public string $reason,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Pembayaran Paket KasirKopi '.$this->planName.' Belum Dapat Dikonfirmasi',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.subscription-rejected',
            with: [
                'invoice' => $this->invoice,
                'planName' => $this->planName,
                'cycleLabel' => $this->cycleLabel,
                'reason' => $this->reason,
                'totalFormatted' => Money::format($this->invoice->total_amount),
                'retryUrl' => url('/paket/bayar?paket='.$this->invoice->plan.'&periode='.$this->invoice->billing_cycle),
            ],
        );
    }
}
