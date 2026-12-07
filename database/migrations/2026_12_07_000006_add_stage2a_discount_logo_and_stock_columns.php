<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('outlets', function (Blueprint $table) {
            $table->string('receipt_logo_path')->nullable()->after('qris_image_path');
            $table->boolean('allow_discount')->default(true)->after('receipt_footer');
            $table->unsignedTinyInteger('max_discount_percent')->default(100)->after('allow_discount');
        });

        Schema::table('menus', function (Blueprint $table) {
            $table->boolean('track_stock')->default(false)->after('is_active');
            $table->integer('stock_qty')->nullable()->after('track_stock');
            $table->unsignedInteger('low_stock_threshold')->nullable()->after('stock_qty');
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->unsignedInteger('subtotal_amount')->default(0)->after('order_type');
            $table->string('discount_type', 15)->default('none')->after('subtotal_amount');
            $table->unsignedInteger('discount_value')->default(0)->after('discount_type');
        });

        // Isi subtotal_amount pada transaksi lama agar tetap konsisten tanpa mengubah data lama.
        DB::table('transactions')
            ->where('subtotal_amount', 0)
            ->update([
                'subtotal_amount' => DB::raw('total_amount + discount_amount'),
            ]);
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn(['subtotal_amount', 'discount_type', 'discount_value']);
        });

        Schema::table('menus', function (Blueprint $table) {
            $table->dropColumn(['track_stock', 'stock_qty', 'low_stock_threshold']);
        });

        Schema::table('outlets', function (Blueprint $table) {
            $table->dropColumn(['receipt_logo_path', 'allow_discount', 'max_discount_percent']);
        });
    }
};
