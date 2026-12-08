<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscription_invoices', function (Blueprint $table) {
            if (! Schema::hasColumn('subscription_invoices', 'telegram_message_id')) {
                $table->unsignedBigInteger('telegram_message_id')->nullable()->after('proof_image_path');
            }
            if (! Schema::hasColumn('subscription_invoices', 'reviewed_by_telegram_id')) {
                $table->string('reviewed_by_telegram_id', 40)->nullable()->after('rejection_reason');
            }
            if (! Schema::hasColumn('subscription_invoices', 'reviewed_by_name')) {
                $table->string('reviewed_by_name', 120)->nullable()->after('reviewed_by_telegram_id');
            }
            if (! Schema::hasColumn('subscription_invoices', 'rejected_at')) {
                $table->timestamp('rejected_at')->nullable()->after('confirmed_at');
            }
        });

        Schema::table('outlets', function (Blueprint $table) {
            if (! Schema::hasColumn('outlets', 'subscription_expires_at')) {
                $table->timestamp('subscription_expires_at')->nullable()->after('subscription_plan');
            }
        });
    }

    public function down(): void
    {
        Schema::table('subscription_invoices', function (Blueprint $table) {
            $cols = array_filter(
                ['telegram_message_id', 'reviewed_by_telegram_id', 'reviewed_by_name', 'rejected_at'],
                static fn (string $col): bool => Schema::hasColumn('subscription_invoices', $col),
            );
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('outlets', function (Blueprint $table) {
            if (Schema::hasColumn('outlets', 'subscription_expires_at')) {
                $table->dropColumn('subscription_expires_at');
            }
        });
    }
};
