<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('outlets', 'points_earn_amount')) {
            Schema::table('outlets', function (Blueprint $table) {
                $table->unsignedInteger('points_earn_amount')->default(10000)->after('max_discount_percent');
                $table->unsignedInteger('point_redeem_value')->default(500)->after('points_earn_amount');
            });
        }

        if (! Schema::hasTable('members')) {
            Schema::create('members', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('outlet_id')->constrained('outlets')->cascadeOnDelete();
                $table->string('name', 120);
                $table->string('phone', 30);
                $table->unsignedInteger('points_balance')->default(0);
                $table->unsignedBigInteger('total_spent')->default(0);
                $table->unsignedInteger('visits_count')->default(0);
                $table->timestamp('last_visit_at')->nullable();
                $table->timestamps();

                $table->unique(['outlet_id', 'phone']);
                $table->index(['outlet_id', 'name']);
            });
        }

        if (! Schema::hasColumn('transactions', 'member_id')) {
            Schema::table('transactions', function (Blueprint $table) {
                $table->foreignUuid('member_id')->nullable()->after('shift_id')->constrained('members')->nullOnDelete();
                $table->unsignedInteger('points_earned')->default(0)->after('discount_amount');
                $table->unsignedInteger('points_redeemed')->default(0)->after('points_earned');
                $table->unsignedInteger('points_discount_amount')->default(0)->after('points_redeemed');
            });
        }

        if (! Schema::hasTable('member_point_ledgers')) {
            Schema::create('member_point_ledgers', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('outlet_id')->constrained('outlets')->cascadeOnDelete();
                $table->foreignUuid('member_id')->constrained('members')->cascadeOnDelete();
                $table->foreignUuid('transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
                $table->string('type', 24);
                $table->integer('points_change');
                $table->unsignedInteger('points_balance_after')->default(0);
                $table->string('description', 255);
                $table->foreignUuid('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->index(['member_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        // Non-destruktif sesuai standar keamanan data KasirKopi
    }
};
