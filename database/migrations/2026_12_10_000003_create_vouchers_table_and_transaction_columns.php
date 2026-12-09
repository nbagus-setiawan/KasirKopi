<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('vouchers')) {
            Schema::create('vouchers', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('outlet_id')->constrained('outlets')->cascadeOnDelete();
                $table->string('code', 32);
                $table->string('name', 120);
                $table->string('discount_type', 16)->default('nominal'); // nominal | percent
                $table->unsignedInteger('discount_value');
                $table->unsignedInteger('min_order_amount')->default(0);
                $table->unsignedInteger('max_discount_amount')->nullable();
                $table->unsignedInteger('usage_limit')->nullable();
                $table->unsignedInteger('used_count')->default(0);
                $table->timestamp('starts_at')->nullable();
                $table->timestamp('ends_at')->nullable();
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->unique(['outlet_id', 'code']);
                $table->index(['outlet_id', 'is_active']);
            });
        }

        if (Schema::hasTable('transactions')) {
            Schema::table('transactions', function (Blueprint $table) {
                if (! Schema::hasColumn('transactions', 'voucher_id')) {
                    $table->foreignUuid('voucher_id')->nullable()->after('member_id')->constrained('vouchers')->nullOnDelete();
                }
                if (! Schema::hasColumn('transactions', 'voucher_code_snapshot')) {
                    $table->string('voucher_code_snapshot', 32)->nullable()->after('discount_amount');
                }
                if (! Schema::hasColumn('transactions', 'voucher_discount_amount')) {
                    $table->unsignedInteger('voucher_discount_amount')->default(0)->after('voucher_code_snapshot');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('transactions')) {
            Schema::table('transactions', function (Blueprint $table) {
                if (Schema::hasColumn('transactions', 'voucher_id')) {
                    $table->dropConstrainedForeignId('voucher_id');
                }
                foreach (['voucher_code_snapshot', 'voucher_discount_amount'] as $col) {
                    if (Schema::hasColumn('transactions', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        Schema::dropIfExists('vouchers');
    }
};
