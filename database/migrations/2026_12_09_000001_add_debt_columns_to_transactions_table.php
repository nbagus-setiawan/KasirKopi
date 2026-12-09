<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->string('customer_name', 120)->nullable()->after('payment_account_info');
            $table->string('customer_phone', 30)->nullable()->after('customer_name');
            $table->unsignedInteger('paid_amount')->default(0)->after('change_amount');
            $table->unsignedInteger('due_amount')->default(0)->after('paid_amount');
            $table->date('debt_due_date')->nullable()->after('due_amount');
            $table->string('debt_notes', 255)->nullable()->after('debt_due_date');
            $table->timestamp('debt_settled_at')->nullable()->after('debt_notes');
            $table->foreignUuid('debt_settled_by')->nullable()->after('debt_settled_at')->constrained('users')->nullOnDelete();
            $table->string('debt_settled_method', 20)->nullable()->after('debt_settled_by');
        });

        // Backfill transaksi selesai yang sudah ada agar paid_amount = total_amount
        DB::table('transactions')
            ->where('status', 'completed')
            ->where('paid_amount', 0)
            ->update([
                'paid_amount' => DB::raw('total_amount'),
                'due_amount' => 0,
            ]);
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('debt_settled_by');
            $table->dropColumn([
                'customer_name',
                'customer_phone',
                'paid_amount',
                'due_amount',
                'debt_due_date',
                'debt_notes',
                'debt_settled_at',
                'debt_settled_method',
            ]);
        });
    }
};
