"use strict";

// Constanta variabel user dan guest dengan dummy account yang sudah disiapkan
const BASE_API = "https://dummyjson.com"
const GUEST_KEY = "guest";
const KEY = "token-profil";

// pengaturan waktu seorang guest berada pada web
const GUEST_TIMER = 60;

// Function untuk menyimpan token dalam session atau local tergantung pemilihan checkbox ingat saya
function simpanToken(token, ingat = false) {
    hapusToken();
    (ingat ? localStorage : sessionStorage).setItem(KEY, token);
}

// Fungsi untuk menghapus token dari web ketika pengguna sudah selesai dengan web tersebut
function hapusToken() {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEY);
}

// Function untuk mengambil token key dari sessionStorage atau localstorage
function ambilToken() {
    return sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY);
}

// function untuk memverifikasi seorang pengguna bahwa token tersebut disimpan dalam localStorage atau masih belum expired
function sudahLogin() {
    const token = ambilToken();
    if (token === null) {
        return false;
    }
    if (exipredToken(token)) {
        hapusToken();
        return false;
    }
    return ambilToken() !== null;
}

// Function login sebagai pengunjung untuk melihat dengan autentikasi encoding sendiri memakai base64 
function loginGuest() {
    const guestLoad = {
        guest: true,
        exp: Math.floor(Date.now()/ 1000) + GUEST_TIMER * 60
    }

    const base64 = btoa(JSON.stringify(guestLoad)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/,"");


    simpanToken(`guest.${base64}.x`, false);
}

// Function untuk melihat apakah sebuah akun guest yang lagi login
function isGuest() {
    return ambilToken()?.startsWith("guest.") ?? false;
}

// Function untuk membaca waktu tersisa token dan mengembalikan boolean jika expired atau tidak 
function exipredToken (token) {
    const data = bacaToken(token);
    return !!(data && data.exp && data.exp * 1000 <= Date.now());
}

// function untuk membaca token dengan decoding string token tersebut
function bacaToken(token) {
    try {
        const data = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        return JSON.parse(atob(data));
    } catch {
        return null;
    }
}

// Function untuk mencoba login user akun tersebut dengan mengirimkan sebuah username dan password, mendapatkan sebuah sesi token dalam akun yang dilogin tersebut
async function tryLogin(username, password, ingat = false) {
    const res = await fetch(`${BASE_API}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json"},
            body: JSON.stringify({ username, password})    
        }
    );

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Login Failed");
    simpanToken(data.accessToken, ingat);
    return data;
}

// function untuk keluar dari web dari dalam, sekaligus menghapus sesi token tersebut
function logOut() {
    hapusToken();
    location.replace("login.html");
}

// function untuk mengecek apakah user sudah melakukan login pada web
function wajibLogin (tujuan = "login.html") {
    if (!sudahLogin()) {
        document.documentElement.style.visibility = "hidden";
        location.replace(tujuan);
        return false
    }

    return true;
}

// Function untuk mengambil token user dan mendapatkan header's dam authorization user tersebut serta sebagai penunjuk login awal ketika waktu token user tersebut habis
async function fetchAman (url, opsi = {}) {
    const token = ambilToken();
    if (!token) {
        location.replace("login.html");
        throw new Error("Belum Login");
    }

    const res = await fetch(url, {
        ...opsi,
        headers: { ...opsi.headers, Authorization: `Bearer ${token}`},
    });

    if(res.status === 401) {
        hapusToken();
        location.replace("login.html?sesi=habis");
        throw new Error("Sesi berakhir");
    }

    return res;
}

