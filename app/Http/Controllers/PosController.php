<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PosController extends Controller
{
    public function index(Request $request): Response
    {
        $outlet = $request->user()->outlet;

        $categories = $outlet->categories()->get(['id', 'name']);
        $menus = $outlet->menus()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'category_id', 'name', 'price']);

        $paymentAccounts = $outlet->activePaymentAccounts()
            ->get(['id', 'provider_name', 'account_number', 'account_holder']);

        return Inertia::render('Pos/Index', [
            'categories' => $categories,
            'menus' => $menus,
            'paymentAccounts' => $paymentAccounts,
        ]);
    }
}
