class Dashboard {
	constructor() {
		this.periode = "hari_ini";
		this.token = 0;
		this.d = {};
		this.a = {};
		this.batasPie = 6;
		this.warna = ["#4e79a7", "#f28e2b", "#59a14f", "#e15759", "#b07aa1", "#edc948"];
		this.setup = this.setup.bind(this);
	}

	// ---------- helper ----------
	angka(v) { return Number(v) || 0; }
	rupiah(v) { return formatMataUang(Math.round(this.angka(v))); }
	labelPeriode() { return this.periode.replace(/_/g, " "); }

	tabelDari(field, header, data) {
		const fr = makeParent("container", field); polos(fr);
		const tabel = headerMaker(fr, header);
		for (const item of data) {
			let teks = html``;
			for (const i of item) teks += `<td>${i}</td>`;
			const tr = document.createElement("tr");
			tr.innerHTML = teks;
			tabel.appendChild(tr);
		}
	}

	tabelAspek(field, data) {
		this.tabelDari(field, ["Aspek", "Nilai"], data);
	}

	// data sedikit pakai pie, data banyak pakai bar
	grafik(jdl, subjdl, lbls, lbl, data) {
		if (data.length <= this.batasPie) {
			pieMaker(this.framePie, jdl, subjdl, lbls, data, this.warna);
		} else {
			grafikMaker(this.frameBar, jdl, subjdl, lbls, lbl, data, "y");
		}
	}

	kosongkan(parent, judul, pesan) {
		const field = pembuatField(parent, judul);
		makeLabel(pesan, "biasa", field).style.color = "red";
	}

	// ---------- persiapan ----------
	siapkanHalaman() {
		resetPop();
		resetJudul("Dashboard");
		document.getElementById("sapa").innerHTML = `<img src="${url}Pictures/wave.gif" alt="Halo..." class="icon-halo"> Halo, ${user}`;

		const t = document.getElementById("tgh");
		t.innerHTML = "";

		const menu = pembuatField(t, "Menu");
		const bar = makeParent("container-horizontal", menu); polos(bar);
		pembuatButtonGambar(bar, [
			["invisible-btn", "Hari ini", () => this.setup("hari_ini"), "Pictures/day.png"],
			["invisible-btn", "Minggu ini", () => this.setup("minggu_ini"), "Pictures/week.png"],
			["invisible-btn", "Bulan ini", () => this.setup("bulan_ini"), "Pictures/month.png"]
		]);

		// grafik di atas, tabel di bawah
		const field = pembuatField(t, "Data dalam grafik");
		this.framePie = makeParent("kisi", field);
		this.frameBar = makeParent("container", field); polos(this.frameBar);
		this.induk = makeParent("frame", t); polos(this.induk);
	}

	async muatData() {
		const filter = encodeURIComponent(JSON.stringify({opr: "semua operator", prd: this.labelPeriode()}));
		const [jual, uang, produk, transaksi, kewajiban, pengeluaran, cadangan, pesanan, daftar] = await Promise.all([
			getDt(`get_data_sold_out_today/${this.periode}`),
			getDt("get_keuangan"),
			getData("produk"),
			getDt("filter_riwayat_penjualan/" + filter),
			getData("kewajiban"),
			getData("Pengeluaran"),
			getData("cadangan_keranjang"),
			getData("permintaan"),
			getDt("permintaan_pendaftaran_user")
		]);
		this.d = {
			jual, uang, cadangan, pesanan, daftar,
			produk: produk ?? [],
			transaksi: transaksi ?? [],
			kewajiban: kewajiban ?? [],
			pengeluaran: pengeluaran ?? []
		};
	}

	analisis() {
		const kategoriById = Object.fromEntries(this.d.produk.map(p => [p.id_produk, p.kategori || "Tanpa kategori"]));
		const opr = {};
		const kat = {};
		const info = {pajak: 0, diskon: 0, tingkat: 0, hpp: 0};

		for (const t of this.d.transaksi) {
			const nama = t.operator || "-";
			opr[nama] ??= {nama: nama, transaksi: 0, total: 0, laba: 0};
			opr[nama].transaksi += 1;
			opr[nama].total += this.angka(t.total);
			opr[nama].laba += this.angka(t.total_laba);
			info.pajak += this.angka(t.kena_pajak);

			let belanja = [];
			try { belanja = JSON.parse(t.data_belanja); } catch { belanja = []; }
			for (const i of belanja) {
				info.diskon += this.angka(i.potongan_diskon);
				info.tingkat += this.angka(i.potongan_tingkat);
				info.hpp += this.angka(i.subtotal_modal);
				const k = kategoriById[i.id] || "Tanpa kategori";
				kat[k] ??= {nama: k, terjual: 0, total: 0, laba: 0};
				kat[k].terjual += this.angka(i.qty_asli);
				kat[k].total += this.angka(i.subtotal_jual);
				kat[k].laba += this.angka(i.laba);
			}
		}
		this.a = {info, operator: Object.values(opr), kategori: Object.values(kat)};
	}

	// ---------- bagian tampilan ----------
	tampilkanPenjualan() {
		const j = this.d.jual;
		if (!j) return this.kosongkan(this.induk, "Penjualan", "Data penjualan tidak tersedia");
		const total = this.angka(j.total);
		const laba = this.angka(j.laba);
		const jumlah = this.angka(j.jumlah);
		const margin = total > 0 ? (laba / total * 100).toFixed(1) : "0";
		const rata = jumlah > 0 ? total / jumlah : 0;
		const i = this.a.info;

		const field = pembuatField(this.induk, `Penjualan ${this.labelPeriode()}`);
		this.tabelAspek(field, [
			["Pemasukan", this.rupiah(total)],
			["Keuntungan", this.rupiah(laba)],
			["Margin keuntungan", margin + "%"],
			["Jumlah transaksi", formatUnit(jumlah, "kali")],
			["Rata-rata per transaksi", this.rupiah(rata)],
			["Produk terjual", formatUnit(j.terjual, "unit")],
			["Harga pokok penjualan", this.rupiah(i.hpp)],
			["Potongan diskon", this.rupiah(i.diskon)],
			["Potongan tingkat", this.rupiah(i.tingkat)],
			["Kena pajak", this.rupiah(i.pajak)]
		]);
	}

	tampilkanKeuangan() {
		const u = this.d.uang;
		if (!u) return this.kosongkan(this.induk, "Kondisi keuangan", "Data keuangan tidak tersedia");
		const kas = this.angka(u.kas);
		const persediaan = this.angka(u.persediaan);
		const asetLain = this.angka(u.aset_lain);
		const modal = this.angka(u.modal);
		const pendapatan = this.angka(u.pendapatan);
		const hpp = this.angka(u.hpp);
		const beban = this.angka(u.beban);
		const pengambilan = this.angka(u.pengambilan);
		const kewajiban = this.d.kewajiban.reduce((s, b) => s + this.angka(b.nilai), 0);
		const labaBersih = pendapatan - hpp - beban;
		const ekuitas = modal + labaBersih - pengambilan;

		const field = pembuatField(this.induk, "Kondisi keuangan");
		this.tabelAspek(field, [
			["Saldo kas", this.rupiah(kas)],
			["Nilai persediaan", this.rupiah(persediaan)],
			["Nilai aset lain", this.rupiah(asetLain)],
			["Total aset", this.rupiah(kas + persediaan + asetLain)],
			["Total kewajiban", this.rupiah(kewajiban)],
			["Ekuitas", this.rupiah(ekuitas)],
			["Pendapatan usaha", this.rupiah(pendapatan)],
			["Beban", this.rupiah(beban)],
			["Laba bersih", this.rupiah(labaBersih)],
			["Pengambilan pemilik", this.rupiah(pengambilan)]
		]);
	}

	tampilkanPeringatan() {
		const hariIni = new Date();
		hariIni.setHours(0, 0, 0, 0);
		const habis = [];
		const menipis = [];
		const kadaluarsa = [];

		for (const p of this.d.produk) {
			const stok = this.angka(p.jumlah);
			const min = this.angka(p.stok_minimum);
			if (stok <= 0) {
				habis.push(p);
			} else if (stok <= min) {
				menipis.push(p);
			}
			if (stok > 0 && p.kadaluarsa) {
				const tgl = new Date(p.kadaluarsa);
				if (!isNaN(tgl)) {
					const sisa = Math.floor((tgl - hariIni) / 86400000);
					if (sisa <= 30) kadaluarsa.push({p: p, sisa: sisa});
				}
			}
		}
		kadaluarsa.sort((a, b) => a.sisa - b.sisa);
		menipis.sort((a, b) => a.jumlah - b.jumlah);

		const field = pembuatField(this.induk, "Peringatan stok");
		this.tabelAspek(field, [
			["Total jenis produk", formatUnit(this.d.produk.length, "produk")],
			["Stok habis", formatUnit(habis.length, "produk")],
			["Stok menipis", formatUnit(menipis.length, "produk")],
			["Kadaluarsa ≤ 30 hari", formatUnit(kadaluarsa.length, "produk")]
		]);

		if (!habis.length && !menipis.length && !kadaluarsa.length) {
			makeLabel("Tidak ada peringatan stok", "biasa", field).style.color = "green";
		}
		if (habis.length) {
			this.tabelDari(field, ["Stok habis", "Kategori"], habis.map(p => [p.nama, p.kategori ?? "-"]));
		}
		if (menipis.length) {
			this.tabelDari(field, ["Stok menipis", "Stok", "Minimum"],
				menipis.map(p => [p.nama, `${p.jumlah} ${p.satuan_jual ?? ""}`, p.stok_minimum]));
		}
		if (kadaluarsa.length) {
			this.tabelDari(field, ["Hampir kadaluarsa", "Tanggal", "Sisa"],
				kadaluarsa.map(({p, sisa}) => [
					p.nama,
					p.kadaluarsa,
					sisa < 0 ? `Lewat ${-sisa} hari` : `${sisa} hari lagi`
				]));
		}
	}

	tampilkanOperasional() {
		const cadangan = Array.isArray(this.d.cadangan) ? this.d.cadangan.length : 0;
		const pesanan = Array.isArray(this.d.pesanan)
			? this.d.pesanan.filter(p => String(p.jenis).toLowerCase() === "pesanan pembeli").length : 0;
		const daftar = Array.isArray(this.d.daftar) ? this.d.daftar.length : 0;

		const field = pembuatField(this.induk, "Operasional");
		this.tabelAspek(field, [
			["Cadangan transaksi", formatUnit(cadangan, "transaksi")],
			["Pesanan pembeli", formatUnit(pesanan, "pesanan")],
			["Permintaan daftar user", formatUnit(daftar, "permintaan")]
		]);
	}

	tampilkanOperator() {
		const data = [...this.a.operator].sort((a, b) => b.total - a.total);
		if (!data.length) return this.kosongkan(this.frameBar, "Kinerja operator", "Data operator tidak tersedia");
		this.grafik("OPERATOR", `Total penjualan per operator ${this.labelPeriode()}`,
			data.map(o => o.nama), "Total penjualan", data.map(o => Math.round(o.total)));
	}

	tampilkanKategori() {
		const data = [...this.a.kategori].sort((a, b) => b.total - a.total);
		if (!data.length) return this.kosongkan(this.frameBar, "Penjualan per kategori", "Data kategori tidak tersedia");
		this.grafik("KATEGORI", `Kontribusi omset per kategori ${this.labelPeriode()}`,
			data.map(k => k.nama), "Total pemasukan", data.map(k => Math.round(k.total)));
	}

	tampilkanProdukTerlaris() {
		const dt = this.d.jual?.data ?? [];
		if (!dt.length) return this.kosongkan(this.frameBar, "Produk terjual", "Data produk terjual tidak tersedia");
		const urut = [...dt].sort((a, b) => b.terjual - a.terjual);
		this.grafik("PRODUK TERLARIS", `Produk terjual ${this.labelPeriode()}`,
			urut.map(p => p.nama), "Terjual", urut.map(p => p.terjual));
	}

	tampilkanTransaksiTerakhir() {
		const data = [...this.d.transaksi].sort((a, b) => this.angka(b.id) - this.angka(a.id)).slice(0, 5);
		if (!data.length) return this.kosongkan(this.induk, "Transaksi terakhir", "Data transaksi tidak tersedia");
		const field = pembuatField(this.induk, "Transaksi terakhir");
		this.tabelDari(field, ["Waktu", "Operator", "Total"],
			data.map(t => [t.waktu, t.operator, this.rupiah(t.total)]));
	}

	tampilkanPengeluaran() {
		const map = {};
		let total = 0;
		for (const p of this.d.pengeluaran) {
			const k = p.kategori || "Lainnya";
			map[k] = (map[k] || 0) + this.angka(p.total);
			total += this.angka(p.total);
		}
		const data = Object.entries(map).sort((a, b) => b[1] - a[1]);
		if (!data.length) return this.kosongkan(this.induk, "Pengeluaran tercatat", "Data pengeluaran tidak tersedia");
		const field = pembuatField(this.induk, "Pengeluaran tercatat");
		this.tabelAspek(field, [
			["Total pengeluaran", this.rupiah(total)],
			["Jumlah catatan", formatUnit(this.d.pengeluaran.length, "catatan")]
		]);
		this.grafik("PENGELUARAN", "Total pengeluaran per kategori",
			data.map(([k]) => k), "Pengeluaran", data.map(([, v]) => Math.round(v)));
	}

	// ---------- alur utama ----------
	async setup(periode = "hari_ini") {
		const id = ++this.token;
		this.periode = periode;
		this.siapkanHalaman();
		await this.muatData();
		if (id !== this.token) return; // user sudah pindah periode/halaman
		this.analisis();
		this.tampilkanPenjualan();
		this.tampilkanKeuangan();
		this.tampilkanPeringatan();
		this.tampilkanOperasional();
		this.tampilkanOperator();
		this.tampilkanKategori();
		this.tampilkanProdukTerlaris();
		this.tampilkanTransaksiTerakhir();
		this.tampilkanPengeluaran();
	}
}
