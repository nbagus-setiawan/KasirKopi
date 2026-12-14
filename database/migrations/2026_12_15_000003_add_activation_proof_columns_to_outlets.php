<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('outlets', function (Blueprint $table): void {
            if (! Schema::hasColumn('outlets', 'activation_payment_channel')) {
                $table->string('activation_payment_channel', 40)->nullable()->after('activation_request_note');
            }
            if (! Schema::hasColumn('outlets', 'activation_proof_path')) {
                $table->string('activation_proof_path', 255)->nullable()->after('activation_payment_channel');
            }
        });
    }

    public function down(): void
    {
        Schema::table('outlets', function (Blueprint $table): void {
            $columns = array_values(array_filter([
                Schema::hasColumn('outlets', 'activation_payment_channel') ? 'activation_payment_channel' : null,
                Schema::hasColumn('outlets', 'activation_proof_path') ? 'activation_proof_path' : null,
            ]));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};
