<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('outlets', function (Blueprint $table): void {
            if (! Schema::hasColumn('outlets', 'activation_requested_at')) {
                $table->timestamp('activation_requested_at')->nullable()->after('activated_at');
            }
            if (! Schema::hasColumn('outlets', 'activation_request_note')) {
                $table->string('activation_request_note', 255)->nullable()->after('activation_requested_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('outlets', function (Blueprint $table): void {
            $columns = array_values(array_filter([
                Schema::hasColumn('outlets', 'activation_requested_at') ? 'activation_requested_at' : null,
                Schema::hasColumn('outlets', 'activation_request_note') ? 'activation_request_note' : null,
            ]));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};
