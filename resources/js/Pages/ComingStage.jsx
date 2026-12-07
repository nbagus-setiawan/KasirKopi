import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Wrench } from 'lucide-react';
import AppLayout from '../Layouts/AppLayout';

export default function ComingStage({ title, subtitle, stageLabel }) {
    const { auth } = usePage().props;
    const backHref = auth?.user?.role === 'owner' ? '/dashboard' : '/kasir';

    return (
        <AppLayout title={title} subtitle={subtitle}>
            <Head title={title} />

            <div className="mx-auto max-w-[560px] rounded-2xl border border-[#EAE0D5] bg-white p-8 text-center shadow-xs">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5EBE0] text-[#8B5A2B]">
                    <Wrench className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="mt-4 inline-block rounded-full bg-[#FAF3EB] px-3 py-1 text-[11.5px] font-bold text-[#8B5A2B]">
                    {stageLabel}
                </span>
                <h2 className="mt-3 text-[20px] font-extrabold text-[#26170F]">{title}</h2>
                <p className="mt-2 text-[13.5px] text-[#7C6350]">{subtitle}</p>
                <div className="mt-6">
                    <Link
                        href={backHref}
                        className="touch-target inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#8B5A2B] px-5 py-2.5 text-[13.5px] font-bold text-white hover:bg-[#6F451E]"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        <span>Kembali</span>
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
