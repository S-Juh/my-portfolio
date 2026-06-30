async function initApp() {
  const amountInput = document.getElementById('amount');
  const fromCurrency = document.getElementById('from-currency');
  const toCurrency = document.getElementById('to-currency');
  const btnConvert = document.querySelector('.btn-convert');
  const notification = document.querySelector('.notification');
  const exchangeRateEl = document.getElementById('exchange-rate');
  const convertedAmountEl = document.getElementById('converted-amount');
  const resultGroup = document.querySelector('.result-group');

  /* 금액 초기값 */
  amountInput.value = '1';

  const btnSwap = document.querySelector('.btn-swap');

  amountInput.addEventListener('input', handleAmountInput);
  btnConvert.addEventListener('click', handleConvert);
  btnSwap.addEventListener('click', handleSwap);
  fromCurrency.addEventListener('change', handleFromCurrencyChange);

  /* KRW 기준 환율 목록 로드 */
  await loadCurrencies();

  /* API 응답 후 기본값 설정: 기준 통화 KRW, 대상 통화 USD */
  fromCurrency.value = 'KRW';
  const usdOpt = Array.from(toCurrency.options).find(o => o.text === 'USD');
  if (usdOpt) usdOpt.selected = true;

  async function loadCurrencies() {
    const res = await fetch('https://api.exchangerate-api.com/v4/latest/KRW');
    const data = await res.json();
    const rates = data.rates;

    /* 기준 통화: key만 */
    Object.keys(rates).forEach(code => {
      fromCurrency.append(new Option(code, code));
    });

    /* 대상 통화: key/value (value=환율) */
    Object.entries(rates).forEach(([code, rate]) => {
      toCurrency.append(new Option(code, rate));
    });

    fromCurrency.disabled = false;
    toCurrency.disabled = false;
  }

  async function loadTargetCurrencies(code) {
    const res = await fetch(`https://api.exchangerate-api.com/v4/latest/${code}`);
    const data = await res.json();
    Object.entries(data.rates).forEach(([c, rate]) => {
      toCurrency.append(new Option(c, rate));
    });
    toCurrency.disabled = false;
  }

  async function handleFromCurrencyChange() {
    /* 대상 통화 초기화 + 비활성화 */
    toCurrency.innerHTML = '<option value="">선택하세요</option>';
    toCurrency.disabled = true;
    resultGroup.classList.remove('show');

    const code = fromCurrency.value;
    if (!code) return;

    await loadTargetCurrencies(code);
  }

  async function handleSwap() {
    const oldFromCode = fromCurrency.value;
    const oldToOpt = toCurrency.options[toCurrency.selectedIndex];
    const oldToCode = oldToOpt ? oldToOpt.text : '';
    /* 양쪽 중 하나라도 선택되지 않은 경우 무동작 */
    if (!oldFromCode || !oldToCode || oldToCode === '선택하세요') return;

    fromCurrency.value = oldToCode;
    toCurrency.innerHTML = '<option value="">선택하세요</option>';
    toCurrency.disabled = true;
    resultGroup.classList.remove('show');
    notification.classList.remove('show');

    await loadTargetCurrencies(oldToCode);

    /* 구 기준 통화를 새 대상 통화로 선택 */
    const targetOpt = Array.from(toCurrency.options).find(o => o.text === oldFromCode);
    if (targetOpt) targetOpt.selected = true;

    handleConvert();
  }

  function handleAmountInput() {
    const selectionStart = amountInput.selectionStart;
    const prevLen = amountInput.value.length;

    /* 콤마 제거 후 숫자·점 외 문자 제거 */
    let raw = amountInput.value.replace(/,/g, '').replace(/[^0-9.]/g, '');

    /* 점이 두 개 이상이면 첫 번째만 유지 */
    const dotIndex = raw.indexOf('.');
    if (dotIndex !== -1) {
      raw = raw.slice(0, dotIndex + 1) + raw.slice(dotIndex + 1).replace(/\./g, '');
    }

    /* 정수부 최대 20자리, 소수부 최대 2자리 */
    if (raw.includes('.')) {
      let [intPart, decPart] = raw.split('.');
      intPart = intPart.slice(0, 20);
      decPart = decPart.slice(0, 2);
      raw = intPart + '.' + decPart;
    } else {
      raw = raw.slice(0, 20);
    }

    /* 천 단위 콤마 삽입 */
    const parts = raw.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const formatted = parts.join('.');

    amountInput.value = formatted;

    /* 커서 위치 보정 */
    const diff = formatted.length - prevLen;
    amountInput.setSelectionRange(selectionStart + diff, selectionStart + diff);
  }

  function handleConvert() {
    const rawAmount = amountInput.value.replace(/,/g, '').trim();
    const fromVal = fromCurrency.value.trim();
    const toVal = toCurrency.value.trim();

    let message = '';
    if (!rawAmount) {
      message = '금액이 없습니다.';
    } else if (!fromVal) {
      message = '기준 통화가 없습니다.';
    } else if (!toVal) {
      message = '대상 통화가 없습니다.';
    }

    if (message) {
      notification.textContent = message;
      notification.classList.add('show');
      resultGroup.classList.remove('show');
      return;
    }

    notification.textContent = '';
    notification.classList.remove('show');

    /* 변환 계산 및 결과 표시 */
    const rate = parseFloat(toVal);
    const result = parseFloat(rawAmount) * rate;
    exchangeRateEl.textContent = rate;
    convertedAmountEl.textContent = result.toLocaleString('ko-KR', { maximumFractionDigits: 6 });
    resultGroup.classList.add('show');
  }
}

document.addEventListener('DOMContentLoaded', initApp);
