<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('outlets')) {
            Schema::table('outlets', function (Blueprint $table) {
                if (! Schema::hasColumn('outlets', 'license_type')) {
                    $table->string('license_type', 32)->default('offline_lifetime')->after('subscription_plan');
                }
                if (! Schema::hasColumn('outlets', 'license_status')) {
                    $table->string('license_status', 32)->default('pending_activation')->after('license_type');
                }
                if (! Schema::hasColumn('outlets', 'licensed_device_id')) {
                    $table->string('licensed_device_id', 100)->nullable()->index()->after('license_status');
                }
                if (! Schema::hasColumn('outlets', 'pending_device_id')) {
                    $table->string('pending_device_id', 100)->nullable()->after('licensed_device_id');
                }
                if (! Schema::hasColumn('outlets', 'activation_code_hash')) {
                    $table->string('activation_code_hash', 255)->nullable()->after('pending_device_id');
                }
                if (! Schema::hasColumn('outlets', 'activation_code_expires_at')) {
                    $table->timestamp('activation_code_expires_at')->nullable()->after('activation_code_hash');
                }
                if (! Schema::hasColumn('outlets', 'activation_token')) {
                    $table->string('activation_token', 128)->nullable()->unique()->after('activation_code_expires_at');
                }
                if (! Schema::hasColumn('outlets', 'activated_at')) {
                    $table->timestamp('activated_at')->nullable()->after('activation_token');
                }
                if (! Schema::hasColumn('outlets', 'license_expires_at')) {
                    $table->timestamp('license_expires_at')->nullable()->after('activated_at');
                }
                if (! Schema::hasColumn('outlets', 'max_cashiers')) {
                    $table->unsignedSmallInteger('max_cashiers')->default(0)->after('license_expires_at');
                }
            });

            // Aktifkan outlet contoh yang sudah ada sebelumnya agar tidak terkunci
            DB::table('outlets')->whereNull('activated_at')->update([
                'license_type' => 'online_subscription',
                'license_status' => 'active',
                'max_cashiers' => 10,
                'activated_at' => now('UTC'),
                'license_expires_at' => now('UTC')->addMonths(2),
            ]);
        }

        // Hapus kolom telegram dari subscription_invoices bila masih ada
        if (Schema::hasTable('subscription_invoices')) {
            Schema::table('subscription_invoices', function (Blueprint $table) {
                foreach (['telegram_message_id', 'reviewed_by_telegram_id'] as $col) {
                    if (Schema::hasColumn('subscription_invoices', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('outlets')) {
            Schema::table('outlets', function (Blueprint $table) {
                $cols = [
                    'license_type',
                    'license_status',
                    'licensed_device_id',
                    'pending_device_id',
                    'activation_code_hash',
                    'activation_code_expires_at',
                    'activation_token',
                    'activated_at',
                    'license_expires_at',
                    'max_cashiers',
                ];
                foreach ($cols as $col) {
                    if (Schema::hasColumn('outlets', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
