<?php

namespace App\Console\Commands;

use App\Models\Outlet;
use App\Models\User;
use App\Services\LicenseActivationService;
use Illuminate\Console\Command;

class IssueLicenseActivationCommand extends Command
{
    protected $signature = 'kasirkopi:terbitkan-aktivasi {identifier : Email pemilik outlet, slug outlet, atau ID perangkat}';

    protected $description = 'Terbitkan kode verifikasi dan link aktivasi lisensi untuk outlet yang menunggu persetujuan Admin';

    public function handle(LicenseActivationService $licenseService): int
    {
        $identifier = trim((string) $this->argument('identifier'));

        $outlet = Outlet::query()
            ->where('slug', $identifier)
            ->orWhere('licensed_device_id', strtoupper($identifier))
            ->first();

        if (! $outlet) {
            $user = User::query()
                ->where('email', mb_strtolower($identifier))
                ->where('role', User::ROLE_OWNER)
                ->first();
            $outlet = $user?->outlet;
        }

        if (! $outlet) {
            $this->error("Outlet atau pemilik dengan identitas '{$identifier}' tidak ditemukan.");

            return self::FAILURE;
        }

        $owner = $outlet->users()->where('role', User::ROLE_OWNER)->first();
        $result = $licenseService->issueActivationForOutlet($outlet);

        $this->info('Kode & Link Aktivasi Lisensi KasirKopi berhasil diterbitkan:');
        $this->line("  Nama Outlet     : {$outlet->name}");
        $this->line('  Nama Pemilik    : ' . ($owner?->name ?? '-'));
        $this->line('  ID Perangkat    : ' . ($outlet->licensed_device_id ?? '-'));
        $this->line("  Jenis Lisensi   : {$outlet->license_type}");
        $this->line("  Kode Verifikasi : {$result['code']}");
        $this->line("  Link Aktivasi   : {$result['activation_url']}");

        return self::SUCCESS;
    }
}
