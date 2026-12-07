<?php

use App\Models\Menu;
use App\Models\Outlet;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('FoundationReady', [
        'outletCount' => Outlet::query()->count(),
        'menuCount' => Menu::query()->where('is_active', true)->count(),
    ]);
})->name('home');
