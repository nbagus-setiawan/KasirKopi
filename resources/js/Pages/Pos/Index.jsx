import { Head } from '@inertiajs/react';
import { Coffee, ShoppingBag } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import { formatRupiah } from '../../utils/format';

export default function PosIndex({ categories = [], menus = [] }) {
    return (
        <AppLayout
            title="Layar Kasir"
            subtitle="Katalog menu aktif outlet siap digunakan — keranjang instan & pembayaran diaktifkan pada Tahap D"
        >
            <Head title="Layar Kasir" />

            <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#8B5A2B] px-4 py-2 text-[13px] font-bold text-white">
                        Semua Menu ({menus.length})
                    </span>
                    {categories.map((cat) => (
                        <span
                            key={cat.id}
                            className="rounded-full border border-[#E5D6C5] bg-white px-4 py-2 text-[13px] font-semibold text-[#543D2C]"
                        >
                            {cat.name}
                        </span>
                    ))}
                </div>

                {menus.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#DFD0BE] bg-white p-10 text-center">
                        <ShoppingBag className="mx-auto h-10 w-10 text-[#B58253]" aria-hidden="true" />
                        <p className="mt-3 text-[15px] font-bold text-[#26170F]">Belum ada menu aktif</p>
                        <p className="mt-1 text-[13px] text-[#7C6350]">
                            Pemilik outlet dapat menambahkan daftar menu melalui halaman Menu & Kategori.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                        {menus.map((menu) => (
                            <div
                                key={menu.id}
                                className="rounded-2xl border border-[#EAE0D5] bg-white p-4 shadow-xs transition hover:border-[#C89666]"
                            >
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5EBE0] text-[#8B5A2B]">
                                    <Coffee className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <div className="mt-3 text-[15px] font-extrabold text-[#26170F]">{menu.name}</div>
                                <div className="mt-1 text-[16px] font-extrabold tabular-nums text-[#8B5A2B]">
                                    {formatRupiah(menu.price)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
