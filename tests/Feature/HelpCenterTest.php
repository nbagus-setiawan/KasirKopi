<?php

namespace Tests\Feature;

use App\Mail\SupportFeedbackMail;
use App\Models\Outlet;
use App\Models\SupportFeedback;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class HelpCenterTest extends TestCase
{
    use RefreshDatabase;

    private function createOutletAndUsers(string $plan, string $slug): array
    {
        $outlet = Outlet::query()->create([
            'name' => 'Kafe '.strtoupper($slug),
            'slug' => $slug,
            'address' => 'Jl. Bantuan '.$slug,
            'timezone' => 'Asia/Jakarta',
            'subscription_plan' => $plan,
            'license_type' => $plan === 'pemula' ? Outlet::LICENSE_OFFLINE_LIFETIME : Outlet::LICENSE_ONLINE_SUBSCRIPTION,
            'license_status' => Outlet::STATUS_ACTIVE,
            'max_cashiers' => $plan === 'pemula' ? 0 : 10,
            'activated_at' => now(),
        ]);

        $owner = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Owner '.$slug,
            'email' => "owner.{$slug}@example.com",
            'password' => 'password123',
            'pin' => '123456',
            'role' => User::ROLE_OWNER,
            'is_active' => true,
        ]);

        $kasir = User::query()->create([
            'outlet_id' => $outlet->id,
            'name' => 'Kasir '.$slug,
            'email' => "kasir.{$slug}@example.com",
            'password' => 'password123',
            'pin' => '654321',
            'role' => User::ROLE_KASIR,
            'is_active' => true,
        ]);

        return compact('outlet', 'owner', 'kasir');
    }

    public function test_semua_paket_dan_peran_bisa_membuka_pusat_bantuan_dan_kirim_masukan_ke_email_admin(): void
    {
        Mail::fake();

        $pemula = $this->createOutletAndUsers('pemula', 'help-pemula');
        $other = $this->createOutletAndUsers('starter', 'help-other');

        // Owner paket Pemula bisa membuka halaman Pusat Bantuan & melihat FAQ
        $this->actingAs($pemula['owner'])
            ->get('/bantuan')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Help/Index', false)
                ->has('faqs', 10)
            );

        // Kirim masukan -> tersimpan & diteruskan ke email admin
        $this->actingAs($pemula['owner'])
            ->post('/bantuan/masukan', [
                'category' => SupportFeedback::CATEGORY_FEATURE,
                'subject' => 'Saran tombol cetak cepat',
                'message' => 'Mohon ditambahkan pintasan cetak struk ulang dari halaman dashboard.',
                'contact_phone' => '081234567890',
            ])
            ->assertRedirect(route('help.index'));

        $this->assertDatabaseHas('support_feedbacks', [
            'outlet_id' => $pemula['outlet']->id,
            'user_id' => $pemula['owner']->id,
            'subject' => 'Saran tombol cetak cepat',
        ]);

        Mail::assertSent(SupportFeedbackMail::class, function (SupportFeedbackMail $mail) use ($pemula) {
            return $mail->feedback->outlet_id === $pemula['outlet']->id
                && $mail->hasTo(config('kasirkopi.support.admin_email'));
        });

        // Kasir di outlet yang sama tidak melihat masukan milik Owner (isolasi peran), dan outlet lain juga tidak melihatnya
        $this->actingAs($pemula['kasir'])
            ->get('/bantuan')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('recentFeedbacks', 0)
            );

        $this->actingAs($other['owner'])
            ->get('/bantuan')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('recentFeedbacks', 0)
            );
    }
}
