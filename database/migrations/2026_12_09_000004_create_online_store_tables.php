<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('outlets', 'online_store_enabled')) {
            Schema::table('outlets', function (Blueprint $table) {
                $table->boolean('online_store_enabled')->default(false)->after('subscription_expires_at');
                $table->string('online_store_whatsapp', 30)->nullable()->after('online_store_enabled');
                $table->string('online_store_description', 255)->nullable()->after('online_store_whatsapp');
                $table->string('delivery_fee_mode', 20)->default('flat')->after('online_store_description');
                $table->unsignedInteger('delivery_flat_fee')->default(5000)->after('delivery_fee_mode');
                $table->unsignedInteger('free_delivery_min_order')->nullable()->after('delivery_flat_fee');
                $table->string('online_order_fee_type', 20)->default('none')->after('free_delivery_min_order');
                $table->unsignedInteger('online_order_fee_value')->default(0)->after('online_order_fee_type');
                $table->boolean('online_allow_cod')->default(true)->after('online_order_fee_value');
                $table->boolean('online_allow_transfer')->default(true)->after('online_allow_cod');
                $table->boolean('online_allow_qris')->default(true)->after('online_allow_transfer');
            });
        }

        if (! Schema::hasTable('delivery_zones')) {
            Schema::create('delivery_zones', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('outlet_id')->constrained('outlets')->cascadeOnDelete();
                $table->string('name', 100);
                $table->unsignedInteger('fee')->default(0);
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestamps();

                $table->index(['outlet_id', 'is_active']);
            });
        }

        if (! Schema::hasTable('online_orders')) {
            Schema::create('online_orders', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('outlet_id')->constrained('outlets')->cascadeOnDelete();
                $table->foreignUuid('transaction_id')->nullable()->constrained('transactions')->nullOnDelete();
                $table->string('order_code', 40)->unique();
                $table->string('status', 20)->default('received')->index();
                $table->string('customer_name', 120);
                $table->string('customer_phone', 30);
                $table->text('delivery_address');
                $table->string('delivery_notes', 255)->nullable();
                $table->string('delivery_zone_name', 100)->nullable();
                $table->string('delivery_fee_mode', 20)->default('flat');
                $table->unsignedBigInteger('subtotal_amount')->default(0);
                $table->unsignedBigInteger('delivery_fee')->default(0);
                $table->unsignedBigInteger('order_fee')->default(0);
                $table->unsignedBigInteger('total_amount')->default(0);
                $table->string('payment_method', 20)->default('cod');
                $table->string('payment_account_info', 255)->nullable();
                $table->string('payment_proof_path', 255)->nullable();
                $table->timestamp('payment_confirmed_at')->nullable();
                $table->foreignUuid('handled_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('ordered_at')->useCurrent();
                $table->timestamp('completed_at')->nullable();
                $table->timestamp('cancelled_at')->nullable();
                $table->string('cancel_reason', 255)->nullable();
                $table->timestamps();

                $table->index(['outlet_id', 'status']);
                $table->index(['outlet_id', 'ordered_at']);
            });
        }

        if (! Schema::hasTable('online_order_items')) {
            Schema::create('online_order_items', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('online_order_id')->constrained('online_orders')->cascadeOnDelete();
                $table->foreignUuid('menu_id')->nullable()->constrained('menus')->nullOnDelete();
                $table->string('menu_name_snapshot', 120);
                $table->unsignedBigInteger('price_snapshot');
                $table->unsignedInteger('qty');
                $table->unsignedBigInteger('subtotal');
                $table->string('notes', 255)->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('online_order_items');
        Schema::dropIfExists('online_orders');
        Schema::dropIfExists('delivery_zones');

        Schema::table('outlets', function (Blueprint $table) {
            $table->dropColumn([
                'online_store_enabled',
                'online_store_whatsapp',
                'online_store_description',
                'delivery_fee_mode',
                'delivery_flat_fee',
                'free_delivery_min_order',
                'online_order_fee_type',
                'online_order_fee_value',
                'online_allow_cod',
                'online_allow_transfer',
                'online_allow_qris',
            ]);
        });
    }
};
