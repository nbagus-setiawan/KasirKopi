<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('menus') && ! Schema::hasColumn('menus', 'cost_price')) {
            Schema::table('menus', function (Blueprint $table) {
                $table->unsignedInteger('cost_price')->nullable()->after('price');
            });
        }

        if (Schema::hasTable('transaction_items') && ! Schema::hasColumn('transaction_items', 'cost_price_snapshot')) {
            Schema::table('transaction_items', function (Blueprint $table) {
                $table->unsignedInteger('cost_price_snapshot')->nullable()->after('price_snapshot');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('transaction_items') && Schema::hasColumn('transaction_items', 'cost_price_snapshot')) {
            Schema::table('transaction_items', function (Blueprint $table) {
                $table->dropColumn('cost_price_snapshot');
            });
        }

        if (Schema::hasTable('menus') && Schema::hasColumn('menus', 'cost_price')) {
            Schema::table('menus', function (Blueprint $table) {
                $table->dropColumn('cost_price');
            });
        }
    }
};
