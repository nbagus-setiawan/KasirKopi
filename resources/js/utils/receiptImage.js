import { formatOrderType, formatPaymentMethod, formatRupiah } from './format';

const MONO_FONT = '"DejaVu Sans Mono", "Liberation Mono", "Courier New", monospace';

function loadImage(url) {
    return new Promise((resolve) => {
        if (!url) {
            resolve(null);
            return;
        }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
    });
}

function createMonochromeLogoCanvas(img, targetW, targetH) {
    const offscreen = document.createElement('canvas');
    offscreen.width = Math.max(1, Math.round(targetW));
    offscreen.height = Math.max(1, Math.round(targetH));
    const ctx = offscreen.getContext('2d');
    if (!ctx) {
        return null;
    }

    ctx.drawImage(img, 0, 0, offscreen.width, offscreen.height);

    try {
        const imageData = ctx.getImageData(0, 0, offscreen.width, offscreen.height);
        const data = imageData.data;
        const contrast = 1.45;

        for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] === 0) {
                continue;
            }
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            const boosted = Math.max(0, Math.min(255, Math.round((lum - 128) * contrast + 128)));
            data[i] = boosted;
            data[i + 1] = boosted;
            data[i + 2] = boosted;
        }

        ctx.putImageData(imageData, 0, 0);
    } catch {
        // Jika gambar tidak mengizinkan pembacaan piksel, tetap kembalikan gambar utuh
    }

    return offscreen;
}

function wrapText(ctx, text, maxWidth) {
    if (!text) {
        return [];
    }

    const paragraphs = String(text).split(/\r?\n/);
    const lines = [];

    for (const paragraph of paragraphs) {
        const words = paragraph.trim().split(/\s+/).filter(Boolean);
        if (words.length === 0) {
            continue;
        }

        let currentLine = words[0];
        for (let i = 1; i < words.length; i++) {
            const candidate = `${currentLine} ${words[i]}`;
            if (ctx.measureText(candidate).width <= maxWidth) {
                currentLine = candidate;
            } else {
                lines.push(currentLine);
                currentLine = words[i];
            }
        }
        lines.push(currentLine);
    }

    return lines;
}

function drawTearEdge(ctx, x, y, width, toothHeight, pointingUp) {
    const toothCount = 34;
    const step = width / toothCount;

    ctx.beginPath();
    if (pointingUp) {
        ctx.moveTo(x, y + toothHeight);
        for (let i = 0; i < toothCount; i++) {
            const midX = x + i * step + step / 2;
            const endX = x + (i + 1) * step;
            ctx.lineTo(midX, y);
            ctx.lineTo(endX, y + toothHeight);
        }
        ctx.lineTo(x + width, y + toothHeight + 1);
        ctx.lineTo(x, y + toothHeight + 1);
    } else {
        ctx.moveTo(x, y);
        for (let i = 0; i < toothCount; i++) {
            const midX = x + i * step + step / 2;
            const endX = x + (i + 1) * step;
            ctx.lineTo(midX, y + toothHeight);
            ctx.lineTo(endX, y);
        }
        ctx.lineTo(x + width, y - 1);
        ctx.lineTo(x, y - 1);
    }
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
}

function drawDashedDivider(ctx, leftX, rightX, y) {
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#444444';
    ctx.lineWidth = 1.5;
    ctx.moveTo(leftX, y);
    ctx.lineTo(rightX, y);
    ctx.stroke();
    ctx.restore();
}

export async function generateReceiptPngBlob(receipt) {
    const canvasWidth = 680;
    const outerPad = 32;
    const paperX = outerPad;
    const paperWidth = canvasWidth - outerPad * 2; // 616px
    const innerPadX = 38;
    const contentLeft = paperX + innerPadX;
    const contentRight = paperX + paperWidth - innerPadX;
    const contentWidth = contentRight - contentLeft; // 540px
    const centerX = paperX + paperWidth / 2;
    const toothHeight = 11;

    const logoImg = await loadImage(receipt.outlet?.receipt_logo_url);
    let logoDims = null;
    if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
        const maxW = 210;
        const maxH = 108;
        const scale = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight, 1);
        logoDims = {
            w: Math.round(logoImg.naturalWidth * scale),
            h: Math.round(logoImg.naturalHeight * scale),
        };
    }

    // Kanvas ukur untuk menghitung tinggi presisi
    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');

    const totalQty = (receipt.items || []).reduce((sum, item) => sum + item.qty, 0);
    const isVoid = receipt.status === 'void';
    const isUnpaid = receipt.status === 'unpaid';
    const isDebt = receipt.payment_method === 'debt';

    mCtx.font = `800 28px ${MONO_FONT}`;
    const outletNameLines = wrapText(mCtx, (receipt.outlet?.name || 'KASIRKOPI').toUpperCase(), contentWidth);

    mCtx.font = `400 19px ${MONO_FONT}`;
    const addressLines = wrapText(mCtx, receipt.outlet?.address || '', contentWidth);

    const preparedItems = (receipt.items || []).map((item) => {
        mCtx.font = `700 21px ${MONO_FONT}`;
        const nameLines = wrapText(mCtx, item.name, contentWidth);
        mCtx.font = `italic 18px ${MONO_FONT}`;
        const noteLines = item.notes ? wrapText(mCtx, `* ${item.notes}`, contentWidth) : [];
        return { ...item, nameLines, noteLines };
    });

    mCtx.font = `400 18px ${MONO_FONT}`;
    const transferInfoLines =
        (receipt.payment_method === 'transfer' || receipt.debt_settled_method === 'transfer') &&
        receipt.payment_account_info
            ? wrapText(mCtx, `Tujuan: ${receipt.payment_account_info}`, contentWidth)
            : [];

    mCtx.font = `400 19px ${MONO_FONT}`;
    const footerLines = wrapText(
        mCtx,
        receipt.outlet?.receipt_footer || 'Terima kasih sudah berkunjung!',
        contentWidth,
    );

    // Hitung total tinggi konten di dalam kertas
    let bodyHeight = 36; // padding atas
    if (logoDims) {
        bodyHeight += logoDims.h + 18;
    }
    bodyHeight += outletNameLines.length * 34;
    if (addressLines.length > 0) {
        bodyHeight += 8 + addressLines.length * 25;
    }
    if (isVoid || isUnpaid) {
        bodyHeight += 48;
    }

    const hasDiscountOrPoints =
        (receipt.discount_amount || 0) > 0 ||
        (receipt.voucher_discount_amount || 0) > 0 ||
        (receipt.points_discount_amount || 0) > 0;
    const hasMemberSummary = Boolean(receipt.member_name) && ((receipt.points_earned || 0) > 0 || (receipt.points_redeemed || 0) > 0);

    bodyHeight += 36; // divider 1
    bodyHeight += (receipt.member_name ? 5 : 4) * 28; // metadata 4-5 baris
    bodyHeight += 36; // divider 2

    for (const item of preparedItems) {
        bodyHeight += item.nameLines.length * 27;
        bodyHeight += 28; // qty x price
        if (item.noteLines.length > 0) {
            bodyHeight += item.noteLines.length * 23;
        }
        bodyHeight += 16; // spasi antar item
    }

    bodyHeight += 24; // divider 3
    if (hasDiscountOrPoints) {
        bodyHeight += 28; // subtotal
        if ((receipt.discount_amount || 0) > 0) bodyHeight += 28;
        if ((receipt.voucher_discount_amount || 0) > 0) bodyHeight += 28;
        if ((receipt.points_discount_amount || 0) > 0) bodyHeight += 28;
        bodyHeight += 6;
    }
    bodyHeight += 14 + 38; // garis solid + baris TOTAL
    bodyHeight += 30; // metode
    if (receipt.payment_method === 'cash') {
        bodyHeight += 28 * 2;
    }
    if (isDebt) {
        if (receipt.customer_name) bodyHeight += 28;
        if (receipt.paid_amount > 0) bodyHeight += 28;
        if (isUnpaid) {
            bodyHeight += 28; // sisa hutang
            if (receipt.debt_due_date_label) bodyHeight += 28;
        } else if (receipt.debt_settled_at_label) {
            bodyHeight += 28; // status lunas
        }
    }
    if (transferInfoLines.length > 0) {
        bodyHeight += 6 + transferInfoLines.length * 24;
    }
    if (hasMemberSummary) {
        bodyHeight += 10;
        if ((receipt.points_earned || 0) > 0) bodyHeight += 26;
        bodyHeight += 26; // saldo poin
    }

    bodyHeight += 36; // divider 4
    bodyHeight += footerLines.length * 26;
    bodyHeight += 42; // -- KasirKopi --
    bodyHeight += 26; // padding bawah

    const canvasHeight = outerPad * 2 + toothHeight * 2 + bodyHeight;

    // Buat kanvas akhir
    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');

    // Latar hangat lembut di sekeliling kertas struk (nyaman di WA mode terang & gelap)
    ctx.fillStyle = '#EFE9E1';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const paperTopY = outerPad + toothHeight;
    const paperBottomY = paperTopY + bodyHeight;

    // Bayangan lembut kertas struk
    ctx.save();
    ctx.shadowColor = 'rgba(26, 17, 11, 0.16)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(paperX, paperTopY, paperWidth, bodyHeight);
    ctx.restore();

    // Tepi sobek bergerigi atas & bawah
    drawTearEdge(ctx, paperX, outerPad, paperWidth, toothHeight, true);
    drawTearEdge(ctx, paperX, paperBottomY, paperWidth, toothHeight, false);

    // Kertas putih bersih (menutup garis sambungan)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(paperX, paperTopY, paperWidth, bodyHeight);

    let y = paperTopY + 36;

    // Logo Outlet Hitam Putih
    if (logoImg && logoDims) {
        const bwLogo = createMonochromeLogoCanvas(logoImg, logoDims.w, logoDims.h);
        if (bwLogo) {
            ctx.drawImage(bwLogo, Math.round(centerX - logoDims.w / 2), Math.round(y), logoDims.w, logoDims.h);
        }
        y += logoDims.h + 18;
    }

    // Nama Outlet
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#000000';
    ctx.font = `800 28px ${MONO_FONT}`;
    for (const line of outletNameLines) {
        ctx.fillText(line, centerX, y);
        y += 34;
    }

    // Alamat Outlet
    if (addressLines.length > 0) {
        y += 8;
        ctx.fillStyle = '#222222';
        ctx.font = `400 19px ${MONO_FONT}`;
        for (const line of addressLines) {
            ctx.fillText(line, centerX, y);
            y += 25;
        }
    }

    // Stempel VOID atau BELUM LUNAS (KASBON)
    if (isVoid || isUnpaid) {
        y += 12;
        const stampText = isVoid ? 'TRANSAKSI DIBATALKAN (VOID)' : 'BELUM LUNAS (KASBON)';
        ctx.font = `800 18px ${MONO_FONT}`;
        const stampW = ctx.measureText(stampText).width + 28;
        const stampH = 32;
        ctx.strokeStyle = '#111111';
        ctx.lineWidth = 2;
        ctx.strokeRect(centerX - stampW / 2, y, stampW, stampH);
        ctx.fillStyle = '#111111';
        ctx.fillText(stampText, centerX, y + 7);
        y += stampH + 4;
    }

    // Divider 1
    y += 18;
    drawDashedDivider(ctx, contentLeft, contentRight, y);
    y += 18;

    // Metadata
    const metaRows = [
        ['No', receipt.invoice_number, true],
        ['Tgl', receipt.date_time_label, false],
        ['Kasir', receipt.cashier_name, false],
        ['Tipe', formatOrderType(receipt.order_type), true],
    ];
    if (receipt.member_name) {
        metaRows.push(['Member', receipt.member_name, true]);
    }

    for (const [label, value, isBold] of metaRows) {
        ctx.fillStyle = '#222222';
        ctx.font = `400 19px ${MONO_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(label, contentLeft, y);

        ctx.fillStyle = '#000000';
        ctx.font = `${isBold ? '700' : '400'} 19px ${MONO_FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(String(value || '-'), contentRight, y);
        y += 28;
    }

    // Divider 2
    y += 14;
    drawDashedDivider(ctx, contentLeft, contentRight, y);
    y += 22;

    // Daftar Item
    for (const item of preparedItems) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#000000';
        ctx.font = `700 21px ${MONO_FONT}`;
        for (const line of item.nameLines) {
            ctx.fillText(line, contentLeft, y);
            y += 27;
        }

        ctx.fillStyle = '#222222';
        ctx.font = `400 20px ${MONO_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(`${item.qty} x ${formatRupiah(item.price)}`, contentLeft, y);

        ctx.fillStyle = '#000000';
        ctx.font = `700 20px ${MONO_FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(formatRupiah(item.subtotal), contentRight, y);
        y += 28;

        if (item.noteLines.length > 0) {
            ctx.fillStyle = '#444444';
            ctx.font = `italic 18px ${MONO_FONT}`;
            ctx.textAlign = 'left';
            for (const nLine of item.noteLines) {
                ctx.fillText(nLine, contentLeft, y);
                y += 23;
            }
        }

        y += 16;
    }

    // Divider 3
    y += 4;
    drawDashedDivider(ctx, contentLeft, contentRight, y);
    y += 20;

    // Subtotal, Diskon & Potongan Poin (jika ada)
    if (hasDiscountOrPoints) {
        ctx.fillStyle = '#222222';
        ctx.font = `400 20px ${MONO_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(`Subtotal (${totalQty} item)`, contentLeft, y);
        ctx.textAlign = 'right';
        ctx.fillText(formatRupiah(receipt.subtotal_amount), contentRight, y);
        y += 28;

        if ((receipt.discount_amount || 0) > 0) {
            const discountLabel =
                receipt.discount_type === 'percent' ? `Diskon (${receipt.discount_value}%)` : 'Diskon';
            ctx.textAlign = 'left';
            ctx.fillText(discountLabel, contentLeft, y);
            ctx.textAlign = 'right';
            ctx.fillText(`-${formatRupiah(receipt.discount_amount)}`, contentRight, y);
            y += 28;
        }

        if ((receipt.voucher_discount_amount || 0) > 0) {
            ctx.textAlign = 'left';
            ctx.fillText(`Voucher (${receipt.voucher_code || '-'})`, contentLeft, y);
            ctx.textAlign = 'right';
            ctx.fillText(`-${formatRupiah(receipt.voucher_discount_amount)}`, contentRight, y);
            y += 28;
        }

        if ((receipt.points_discount_amount || 0) > 0) {
            ctx.textAlign = 'left';
            ctx.fillText(`Tukar ${receipt.points_redeemed || 0} Poin`, contentLeft, y);
            ctx.textAlign = 'right';
            ctx.fillText(`-${formatRupiah(receipt.points_discount_amount)}`, contentRight, y);
            y += 28;
        }

        y += 6;
    }

    // Garis Solid + TOTAL
    ctx.beginPath();
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2;
    ctx.moveTo(contentLeft, y);
    ctx.lineTo(contentRight, y);
    ctx.stroke();
    y += 14;

    ctx.fillStyle = '#000000';
    ctx.font = `800 27px ${MONO_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('TOTAL', contentLeft, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatRupiah(receipt.total_amount), contentRight, y);
    y += 38;

    // Metode & Kembalian
    ctx.fillStyle = '#222222';
    ctx.font = `400 19px ${MONO_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('Metode', contentLeft, y);
    ctx.fillStyle = '#000000';
    ctx.font = `700 19px ${MONO_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(formatPaymentMethod(receipt.payment_method), contentRight, y);
    y += 30;

    if (receipt.payment_method === 'cash') {
        ctx.fillStyle = '#222222';
        ctx.font = `400 19px ${MONO_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText('Tunai', contentLeft, y);
        ctx.textAlign = 'right';
        ctx.fillText(formatRupiah(receipt.cash_received), contentRight, y);
        y += 28;

        ctx.fillStyle = '#000000';
        ctx.font = `700 19px ${MONO_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText('Kembalian', contentLeft, y);
        ctx.textAlign = 'right';
        ctx.fillText(formatRupiah(receipt.change_amount), contentRight, y);
        y += 28;
    }

    if (isDebt) {
        if (receipt.customer_name) {
            ctx.fillStyle = '#222222';
            ctx.font = `400 19px ${MONO_FONT}`;
            ctx.textAlign = 'left';
            ctx.fillText('Pelanggan', contentLeft, y);
            ctx.fillStyle = '#000000';
            ctx.font = `700 19px ${MONO_FONT}`;
            ctx.textAlign = 'right';
            ctx.fillText(receipt.customer_name, contentRight, y);
            y += 28;
        }
        if (receipt.paid_amount > 0) {
            ctx.fillStyle = '#222222';
            ctx.font = `400 19px ${MONO_FONT}`;
            ctx.textAlign = 'left';
            ctx.fillText(isUnpaid ? 'DP Dibayar' : 'Dibayar', contentLeft, y);
            ctx.textAlign = 'right';
            ctx.fillText(formatRupiah(receipt.paid_amount), contentRight, y);
            y += 28;
        }
        if (isUnpaid) {
            ctx.fillStyle = '#000000';
            ctx.font = `700 19px ${MONO_FONT}`;
            ctx.textAlign = 'left';
            ctx.fillText('Sisa Hutang', contentLeft, y);
            ctx.textAlign = 'right';
            ctx.fillText(formatRupiah(receipt.due_amount), contentRight, y);
            y += 28;

            if (receipt.debt_due_date_label) {
                ctx.fillStyle = '#222222';
                ctx.font = `400 19px ${MONO_FONT}`;
                ctx.textAlign = 'left';
                ctx.fillText('Jatuh Tempo', contentLeft, y);
                ctx.textAlign = 'right';
                ctx.fillText(receipt.debt_due_date_label, contentRight, y);
                y += 28;
            }
        } else if (receipt.debt_settled_at_label) {
            ctx.fillStyle = '#000000';
            ctx.font = `700 19px ${MONO_FONT}`;
            ctx.textAlign = 'left';
            ctx.fillText('Pelunasan', contentLeft, y);
            ctx.textAlign = 'right';
            ctx.fillText(
                receipt.debt_settled_method ? formatPaymentMethod(receipt.debt_settled_method) : 'Lunas',
                contentRight,
                y,
            );
            y += 28;
        }
    }

    if (transferInfoLines.length > 0) {
        y += 6;
        ctx.fillStyle = '#222222';
        ctx.font = `400 18px ${MONO_FONT}`;
        ctx.textAlign = 'left';
        for (const tLine of transferInfoLines) {
            ctx.fillText(tLine, contentLeft, y);
            y += 24;
        }
    }

    if (hasMemberSummary) {
        y += 10;
        if ((receipt.points_earned || 0) > 0) {
            ctx.fillStyle = '#222222';
            ctx.font = `400 18px ${MONO_FONT}`;
            ctx.textAlign = 'left';
            ctx.fillText('Poin Didapat', contentLeft, y);
            ctx.fillStyle = '#000000';
            ctx.font = `700 18px ${MONO_FONT}`;
            ctx.textAlign = 'right';
            ctx.fillText(`+${receipt.points_earned} poin`, contentRight, y);
            y += 26;
        }
        ctx.fillStyle = '#222222';
        ctx.font = `400 18px ${MONO_FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText('Saldo Poin Member', contentLeft, y);
        ctx.fillStyle = '#000000';
        ctx.font = `700 18px ${MONO_FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(`${receipt.member_points_balance ?? 0} poin`, contentRight, y);
        y += 26;
    }

    // Divider 4
    y += 16;
    drawDashedDivider(ctx, contentLeft, contentRight, y);
    y += 20;

    // Footer Ucapan
    ctx.textAlign = 'center';
    ctx.fillStyle = '#111111';
    ctx.font = `400 19px ${MONO_FONT}`;
    for (const line of footerLines) {
        ctx.fillText(line, centerX, y);
        y += 26;
    }

    y += 14;
    ctx.fillStyle = '#555555';
    ctx.font = `600 17px ${MONO_FONT}`;
    ctx.fillText('-- KASIRKOPI --', centerX, y);

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (blob) {
                    resolve(blob);
                } else {
                    reject(new Error('Gagal membuat gambar struk.'));
                }
            },
            'image/png',
            1,
        );
    });
}

export function triggerDownloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
}
