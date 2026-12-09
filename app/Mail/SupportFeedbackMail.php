<?php

namespace App\Mail;

use App\Models\SupportFeedback;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SupportFeedbackMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public readonly SupportFeedback $feedback) {}

    public function envelope(): Envelope
    {
        $outletName = $this->feedback->outlet?->name ?? 'Outlet KasirKopi';

        return new Envelope(
            subject: "[Pusat Bantuan KasirKopi] {$this->feedback->categoryLabel()} - {$outletName}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.support-feedback',
        );
    }
}
