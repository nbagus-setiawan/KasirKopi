<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('outlets', 'latitude')) {
            Schema::table('outlets', function (Blueprint $table) {
                $table->decimal('latitude', 10, 7)->nullable()->after('address');
                $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
                $table->decimal('delivery_max_radius_km', 5, 2)->default(5.00)->after('delivery_flat_fee');
                $table->unsignedInteger('delivery_base_fee')->default(3000)->after('delivery_max_radius_km');
                $table->unsignedInteger('delivery_per_km_fee')->default(2000)->after('delivery_base_fee');
            });
        }

        if (! Schema::hasColumn('delivery_zones', 'distance_km')) {
            Schema::table('delivery_zones', function (Blueprint $table) {
                $table->decimal('distance_km', 6, 2)->nullable()->after('fee');
            });
        }

        if (! Schema::hasColumn('online_orders', 'customer_latitude')) {
            Schema::table('online_orders', function (Blueprint $table) {
                $table->decimal('customer_latitude', 10, 7)->nullable()->after('delivery_zone_name');
                $table->decimal('customer_longitude', 10, 7)->nullable()->after('customer_latitude');
                $table->decimal('delivery_distance_km', 6, 2)->nullable()->after('customer_longitude');
            });
        }
    }

    public function down(): void
    {
        Schema::table('online_orders', function (Blueprint $table) {
            $table->dropColumn(['customer_latitude', 'customer_longitude', 'delivery_distance_km']);
        });

        Schema::table('delivery_zones', function (Blueprint $table) {
            $table->dropColumn(['distance_km']);
        });

        Schema::table('outlets', function (Blueprint $table) {
            $table->dropColumn([
                'latitude',
                'longitude',
                'delivery_max_radius_km',
                'delivery_base_fee',
                'delivery_per_km_fee',
            ]);
        });
    }
};
