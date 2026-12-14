<?php

namespace Tests\Feature;

use App\Models\AdminChatMessage;
use App\Models\AdminChatThread;
use App\Models\Outlet;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminChatTest extends TestCase
{
    use RefreshDatabase;

    private function seedOutlet(string $slug = 'kopi-chat', string $plan = 'starter', string $status = Outlet::STATUS_ACTIVE): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Outlet ' . strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Dukungan No. 1',
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => $plan,
            'subscription_expires_at' => $plan === 'pemula' ? null : now()->addMonth(),
            'license_type' => $plan === 'pemula' ? Outlet::LICENSE_OFFLINE_LIFETIME : Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => $status,
            'max_cashiers' => $plan === 'pemula' ? 0 : 10,
            'activated_at' => $status === Outlet::STATUS_ACTIVE ? now() : null,
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Owner ' . $slug,
            'email' => "owner-{$slug}@kasirkopi.test",
            'password' => 'password123',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasir = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kasir ' . $slug,
            'email' => "kasir-{$slug}@kasirkopi.test",
            'password' => 'password123',
            'pin' => '654321',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        return compact('outlet', 'owner', 'kasir');
    }

    public function test_pemula_and_kasir_cannot_access_admin_chat(): void
    {
        $pemula = $this->seedOutlet('pemula-chat', 'pemula');
        $starter = $this->seedOutlet('starter-chat', 'starter');

        $this->actingAs($pemula['owner'])
            ->get('/chat-admin')
            ->assertRedirect(route('subscription.manage'));

        $this->actingAs($starter['kasir'])
            ->getJson('/chat-admin')
            ->assertForbidden();
    }

    public function test_starter_and_bisnis_owners_can_chat_with_admin_with_priority_flag(): void
    {
        $starter = $this->seedOutlet('starter-chat-ok', 'starter');
        $bisnis = $this->seedOutlet('bisnis-chat-ok', 'bisnis');

        // Starter membuat percakapan -> priority normal
        $this->actingAs($starter['owner'])
            ->post('/chat-admin', [
                'subject' => 'Tanya Ekspor Data',
                'body' => 'Bagaimana cara unduh laporan bulanan?',
            ])
            ->assertRedirect();

        $starterThread = AdminChatThread::query()->where('outlet_id', $starter['outlet']->id)->firstOrFail();
        $this->assertSame(AdminChatThread::PRIORITY_HIGH, $starterThread->priority);

        // Bisnis membuat percakapan -> priority high (Prioritas)
        $this->actingAs($bisnis['owner'])
            ->post('/chat-admin', [
                'subject' => 'Butuh Bantuan Printer 58mm',
                'body' => 'Mohon panduan setting ukuran kertas.',
            ])
            ->assertRedirect();

        $bisnisThread = AdminChatThread::query()->where('outlet_id', $bisnis['outlet']->id)->firstOrFail();
        $this->assertSame(AdminChatThread::PRIORITY_HIGH, $bisnisThread->priority);

        // Simulasi Admin membalas -> Owner membaca -> read_at terisi dan Owner bisa membalas lagi
        AdminChatMessage::query()->create([
            'thread_id' => $bisnisThread->id,
            'sender_type' => AdminChatMessage::SENDER_ADMIN,
            'sender_name' => 'Tim Support KasirKopi',
            'body' => 'Silakan pilih 58 mm di dialog cetak browser.',
        ]);

        $this->actingAs($bisnis['owner'])
            ->get("/chat-admin?thread={$bisnisThread->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Owner/Chat/Index', false)
                ->where('isPriorityPlan', true)
                ->has('activeDetail.messages', 2));

        $this->assertSame(
            0,
            AdminChatMessage::query()
                ->where('thread_id', $bisnisThread->id)
                ->where('sender_type', AdminChatMessage::SENDER_ADMIN)
                ->whereNull('read_at')
                ->count(),
        );

        // Owner membalas via JSON
        $this->actingAs($bisnis['owner'])
            ->postJson("/chat-admin/{$bisnisThread->id}/pesan", [
                'body' => 'Baik, terima kasih sudah berhasil!',
            ])
            ->assertOk()
            ->assertJsonCount(3, 'messages');

        // Owner menandai selesai
        $this->actingAs($bisnis['owner'])
            ->patch("/chat-admin/{$bisnisThread->id}/status", ['status' => 'resolved'])
            ->assertRedirect();

        $this->assertSame(AdminChatThread::STATUS_RESOLVED, $bisnisThread->fresh()->status);
    }

    public function test_admin_chat_enforces_tenant_isolation(): void
    {
        $outletA = $this->seedOutlet('chat-a', 'starter');
        $outletB = $this->seedOutlet('chat-b', 'starter');

        $threadA = AdminChatThread::query()->create([
            'outlet_id' => $outletA['outlet']->id,
            'owner_id' => $outletA['owner']->id,
            'subject' => 'Rahasia Outlet A',
            'priority' => AdminChatThread::PRIORITY_NORMAL,
            'status' => AdminChatThread::STATUS_OPEN,
            'last_message_at' => now(),
        ]);

        $this->actingAs($outletB['owner'])
            ->getJson("/chat-admin/{$threadA->id}/pesan")
            ->assertForbidden();

        $this->actingAs($outletB['owner'])
            ->postJson("/chat-admin/{$threadA->id}/pesan", ['body' => 'Halo'])
            ->assertForbidden();
    }
}
