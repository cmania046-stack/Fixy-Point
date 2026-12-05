import subprocess, os
from rich.console import Console
from rich.panel import Panel
from rich import box

folder_lagu = "/storage/emulated/0/Download"
console = Console()

def kumpulkan_lagu(folder):
	path_lagu = []
	for item in os.listdir(folder):
		path = os.path.join(folder, item)
		if os.path.isfile:
			if path.endswith(".mp3"):
				path_lagu.append(path)
		elif os.path.isdir:
			path_lagu.extend(kumpulkan_lagu(path))
	return path_lagu
	
def putar_lagu(lagu, mode=None):
	if isinstance(lagu, str):
		print(f"\nSEDANG MEMUTAR: {os.path.basename(lagu)}\n")
		subprocess.run(["mpv", lagu])
	elif isinstance(lagu, list):
		if not mode:
			subprocess.run(["mpv", *lagu])
		else:
			subprocess.run(["mpv", f"--loop-playlist={mode}", *lagu])
	
def utama():
	lagu = kumpulkan_lagu(folder_lagu)
	if len(lagu) == 0:
		print("Lagu kosong")
	else:
		while True:
			teks_panel = "\n"
			print()
			for i, song in enumerate(lagu):
				teks_panel += f"{i+1}. {os.path.basename(song)}\n\n"
			panel_lagu = Panel(
				teks_panel,
				title = "DAFTAR LAGU",
				title_align = "center",
				subtitle = "mpv",
				subtitle_align = "right",
				box = box.ROUNDED
			)
			console.print(panel_lagu)
			print()
			teks_menu = f"\n{'1. Putar satu lagu':<20} 2. Putar semua\n"
			teks_menu += f"{'3. Putar dan ulang':<20} 4. Buat playlist\n"
			teks_menu += f"{'5. Keluar':<20}\n"
			
			panel_menu = Panel(
				teks_menu,
				title = "MENU UTAMA",
				title_align = "center"
			)
			console.print(panel_menu)
			pilih = input("Silahkan masukkan pilihan: ").strip()
			if pilih == "1":
				nomor = input("Masukkan nomor urut lagu yang ingin diputar: ")
				if not nomor.isdigit():
					print("Input tidak valid")
					continue
				putar_lagu(lagu[int(nomor) - 1])
			elif pilih == "2":
				putar_lagu(lagu)
			elif pilih == "3":
				putar_lagu(lagu, "inf")
			elif pilih == "4":
				songs = input("Masukkan nomor urut lagu. PISAHKAN DENGAN KOMA (,): ")
				idx = songs.split(",")
				daftar_lagu = [lagu[int(nomor.strip()) - 1] for nomor in idx]
				putar_lagu(daftar_lagu)
				
			elif pilih == "5":
				break
			else:
				continue
			
if __name__ == "__main__":
	utama()
			