<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('subscription_invoices', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('invoice_number', 40)->unique();
            $table->foreignUuid('outlet_id')->nullable()->constrained('outlets')->nullOnDelete();
            $table->foreignUuid('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('owner_name', 120);
            $table->string('email', 150)->index();
            $table->string('outlet_name', 120);
            $table->text('outlet_address')->nullable();
            $table->string('plan', 20); // starter | bisnis
            $table->string('billing_cycle', 20); // monthly | semiannual | annual
            $table->string('payment_channel', 20); // dana | seabank | bni
            $table->unsignedInteger('normal_amount');
            $table->unsignedInteger('base_amount');
            $table->unsignedSmallInteger('unique_code');
            $table->unsignedInteger('total_amount');
            $table->string('pending_unique_key', 64)->nullable()->unique();
            $table->string('proof_image_path')->nullable();
            $table->string('status', 30)->default('waiting_confirmation')->index();
            $table->text('rejection_reason')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subscription_invoices');
    }
};
