<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cashier_shifts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('outlet_id')->constrained('outlets')->cascadeOnDelete();
            $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignUuid('closed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 20)->default('open')->index();
            $table->timestamp('opened_at');
            $table->timestamp('closed_at')->nullable();
            $table->unsignedBigInteger('opening_cash')->default(0);
            $table->unsignedBigInteger('expected_cash')->nullable();
            $table->unsignedBigInteger('actual_cash')->nullable();
            $table->bigInteger('cash_difference')->nullable();
            $table->unsignedInteger('total_transactions')->default(0);
            $table->unsignedBigInteger('total_sales')->default(0);
            $table->unsignedBigInteger('cash_sales')->default(0);
            $table->unsignedBigInteger('qris_sales')->default(0);
            $table->unsignedBigInteger('transfer_sales')->default(0);
            $table->unsignedBigInteger('debt_sales')->default(0);
            $table->unsignedInteger('void_count')->default(0);
            $table->string('opening_notes', 255)->nullable();
            $table->string('closing_notes', 500)->nullable();
            $table->timestamps();

            $table->index(['outlet_id', 'status']);
            $table->index(['outlet_id', 'user_id', 'status']);
            $table->index(['outlet_id', 'opened_at']);
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->foreignUuid('shift_id')
                ->nullable()
                ->after('cashier_id')
                ->constrained('cashier_shifts')
                ->nullOnDelete();

            $table->index(['outlet_id', 'shift_id']);
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropIndex(['outlet_id', 'shift_id']);
            $table->dropConstrainedForeignId('shift_id');
        });

        Schema::dropIfExists('cashier_shifts');
    }
};
