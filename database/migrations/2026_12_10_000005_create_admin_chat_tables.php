<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('admin_chat_threads')) {
            Schema::create('admin_chat_threads', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('outlet_id')->constrained('outlets')->cascadeOnDelete();
                $table->foreignUuid('owner_id')->constrained('users')->cascadeOnDelete();
                $table->string('subject', 150);
                $table->string('priority', 20)->default('normal'); // normal | priority
                $table->string('status', 20)->default('open'); // open | resolved
                $table->timestamp('last_message_at')->nullable();
                $table->timestamps();

                $table->index(['outlet_id', 'status', 'last_message_at']);
            });
        }

        if (! Schema::hasTable('admin_chat_messages')) {
            Schema::create('admin_chat_messages', function (Blueprint $table) {
                $table->uuid('id')->primary();
                $table->foreignUuid('thread_id')->constrained('admin_chat_threads')->cascadeOnDelete();
                $table->string('sender_type', 20); // owner | admin
                $table->uuid('sender_id')->nullable();
                $table->string('sender_name', 120);
                $table->text('body');
                $table->timestamp('read_at')->nullable();
                $table->timestamps();

                $table->index(['thread_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_chat_messages');
        Schema::dropIfExists('admin_chat_threads');
    }
};
