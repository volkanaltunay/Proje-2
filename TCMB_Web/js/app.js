//Swiper Js Kodları
var swiper = new Swiper(".mySwiper", {
    loop: true, // Sonsuz döngü
    autoplay: {
        delay: 4000,
        disableOnInteraction: false,
    },
});


const dateInput = document.getElementById('dateInput');
const fetchRatesBtn = document.getElementById('fetchRatesBtn');
const fromCurrency = document.getElementById('fromCurrency');
const toCurrency = document.getElementById('toCurrency');
const amountInput = document.getElementById('amount');
const calculateBtn = document.getElementById('calculateBtn');
const resultSpan = document.getElementById('result');
const ratesTableBody = document.querySelector('#ratesTable tbody');
const ctx = document.getElementById('chart').getContext('2d');

let currentRates = null;
let chart = null;

// Fonksiyon: Kurları getir
function fetchRates() {
  const tarih = dateInput.value;
  if (!tarih) {
    toastr.error('Lütfen tarih seçin.');
    return;
  }
  fetch(`kurapi.php?tarih=${tarih}`)
    .then(res => res.json())
    .then(data => {
      if (data.error && data.error !== 'Veri bulunamadı') {
        toastr.error(data.error);
        clearData();
        return;
      }

      currentRates = data.rates;
      currentRates['TRY'] = { isim: 'Türk Lirası', alis: 1, satis: 1 };

      // LocalStorage'a kaydet
      localStorage.setItem(
        'lastRates',
        JSON.stringify({
          tarih,
          rates: currentRates
        })
      );

      fillCurrencySelectors(currentRates);
      fillRatesTable(currentRates);
      updateChart(currentRates);
      resultSpan.textContent = '0';
    })
    .catch(err => {
      toastr.error('Veri alınırken hata oluştu.');
      clearData();
    });
}
  dateInput.addEventListener('input', () => {
  if (!dateInput.value) return;

  const selectedDate = new Date(dateInput.value);
  const today = new Date();

  // Hafta sonu kontrolü
  const day = selectedDate.getDay(); // 0 = Pazar, 6 = Cumartesi
  if (day === 0 || day === 6) {
    toastr.error('Hafta sonu veri bulunmamaktadır. Lütfen hafta içi bir tarih seçin.');
    dateInput.value = '';
    return;
  }

  // Bugün ve saat kontrolü
  if (selectedDate.toDateString() === today.toDateString()) {
    const nowHours = today.getHours();
    const nowMinutes = today.getMinutes();

    if (nowHours < 15 || (nowHours === 15 && nowMinutes < 30)) {
      toastr.error('Bugünkü veriler saat 15:30’dan sonra yayınlanmaktadır.');
      dateInput.value = '';
      return;
    }
  }

  // Tüm kontroller geçtiyse otomatik kurları getir
  fetchRates(dateInput.value);
  });

// Butona tıklayınca fonksiyonu çalıştır
fetchRatesBtn.addEventListener('click', fetchRates);

// Sayfa açıldığında localStorage verisi varsa göster
window.addEventListener('DOMContentLoaded', () => {
  const storedData = localStorage.getItem('lastRates');
  if (storedData) {
    const parsed = JSON.parse(storedData);
    dateInput.value = parsed.tarih; 
    currentRates = parsed.rates;
    fillCurrencySelectors(currentRates);
    fillRatesTable(currentRates);
    updateChart(currentRates);
    resultSpan.textContent = '0';
  }
});

  // Dropdownları doldur
  function fillCurrencySelectors(rates) {
    [fromCurrency, toCurrency].forEach(select => {
      select.innerHTML = '';
      for (const kod in rates) {
        const option = document.createElement('option');
        option.value = kod;
        option.textContent = `${kod} - ${rates[kod].isim}`;
        select.appendChild(option);
      }
    });
    fromCurrency.value = 'USD';
    toCurrency.value = 'TRY';
  }

  // Tabloyu doldur
  function fillRatesTable(rates) {
    ratesTableBody.innerHTML = '';
    for (const kod in rates) {
      const { isim, alis, satis } = rates[kod];
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${kod}</td><td>${isim}</td><td>${alis.toFixed(4)}</td><td>${satis.toFixed(4)}</td>`;
      ratesTableBody.appendChild(tr);
    }
  }

  // Hesaplama
  calculateBtn.addEventListener('click', () => {
    if (!currentRates) {
      toastr.error('Önce kurları getiriniz.');
      return;
    }
    const from = fromCurrency.value;
    const to = toCurrency.value;
    const amount = parseFloat(amountInput.value);
    if (isNaN(amount) || amount <= 0) {
      toastr.error('Geçerli bir miktar girin.');
      return;
    }
    else{
      toastr.success (`Hesaplama başarılı `);
    }

    let tryAmount;
 // TRY'ye çevir
    if (from === 'TRY') {
      tryAmount = amount;
    } else {
      tryAmount = amount * currentRates[from].satis;
    }
// Hesaplanan TRY miktarını hedef para birimine çevir
    let finalAmount;

    if (to === 'TRY') {
      finalAmount = tryAmount;
    } else {
      finalAmount = tryAmount / currentRates[to].alis;
    }

    resultSpan.textContent = finalAmount.toFixed(4) + ` ${to}`;
  });

  // Verileri temizle
  function clearData() {
    currentRates = null;
    fromCurrency.innerHTML = '';
    toCurrency.innerHTML = '';
    ratesTableBody.innerHTML = '';
    resultSpan.textContent = '0';
    if (chart) {
      chart.destroy();
      chart = null;
    }
  }

  // Grafik güncelle
  function updateChart(rates) {
    const labels = Object.keys(rates);
    const alisData = labels.map(kod => rates[kod].alis);
    const satisData = labels.map(kod => rates[kod].satis);

    if (chart) {
      chart.destroy();
      toastr.success(`Grafik güncelendi`);
    }

    chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Alış Kuru (TRY)',
            data: alisData,
            backgroundColor: 'rgba(54, 162, 235, 0.7)',
            borderRadius: 4,
          },
          {
            label: 'Satış Kuru (TRY)',
            data: satisData,
            backgroundColor: 'rgba(255, 99, 132, 0.7)',
            borderRadius: 4,
          }
        ]
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true }
        },
        plugins: {
          legend: { position: 'top' }
        }
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
  const today = new Date().toISOString().slice(0, 10); 
  dateInput.value = today;
  fetchRatesBtn.click(); 
});

// JavaScript code for button click events
const navButtons = document.querySelectorAll('.nav-link-tcmb');
const overlay = document.getElementById('overlay');
const closeModal = document.getElementById('closeModal');
const modalTitle = document.getElementById('modalTitle');
const modalText = document.getElementById('modalText');

navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        modalTitle.textContent = btn.getAttribute('data-title');
        modalText.innerHTML = btn.getAttribute('data-content');
        overlay.style.display = 'flex';
    });
});

// Kapatma butonu
closeModal.addEventListener('click', () => {
    overlay.style.display = 'none';
});

// Boş alana tıklayınca kapat
overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
        overlay.style.display = 'none';
    }
});

