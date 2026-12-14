<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('transactions')) {
            Schema::table('transactions', function (Blueprint $table) {
                if (! Schema::hasColumn('transactions', 'kitchen_status')) {
                    $table->string('kitchen_status', 20)->default('queued')->after('status');
                }
                if (! Schema::hasColumn('transactions', 'kitchen_started_at')) {
                    $table->timestamp('kitchen_started_at')->nullable()->after('kitchen_status');
                }
                if (! Schema::hasColumn('transactions', 'kitchen_ready_at')) {
                    $table->timestamp('kitchen_ready_at')->nullable()->after('kitchen_started_at');
                }
                if (! Schema::hasColumn('transactions', 'kitchen_served_at')) {
                    $table->timestamp('kitchen_served_at')->nullable()->after('kitchen_ready_at');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('transactions')) {
            Schema::table('transactions', function (Blueprint $table) {
                foreach (['kitchen_status', 'kitchen_started_at', 'kitchen_ready_at', 'kitchen_served_at'] as $col) {
                    if (Schema::hasColumn('transactions', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
