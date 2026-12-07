<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('outlets', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('address')->nullable();
            $table->string('timezone', 40)->default('Asia/Jakarta');
            $table->string('qris_image_path')->nullable();
            $table->string('receipt_footer', 255)->nullable();
            $table->string('subscription_plan', 20)->default('pemula');
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreign('outlet_id')
                ->references('id')
                ->on('outlets')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['outlet_id']);
        });

        Schema::dropIfExists('outlets');
    }
};
