let expressionDisplay = document.getElementById('expression');
let resultDisplay = document.getElementById('result');
let currentInput = '0';
let expression = '';
let lastResult = null;
let justCalculated = false;
let waitingForNewNumber = false;

function updateDisplay() {
    // 演算子入力中または計算前は途中式を表示
    if (expression && !justCalculated) {
        if (waitingForNewNumber) {
            // 演算子入力直後（数字待ち）
            expressionDisplay.textContent = expression;
        } else {
            // 数字入力中
            expressionDisplay.textContent = expression + currentInput;
        }
    }
    resultDisplay.textContent = currentInput;
}

function inputNumber(num) {
    if (justCalculated) {
        // 計算直後に数字を入力したら新しい計算を開始
        expression = '';
        currentInput = num;
        justCalculated = false;
        waitingForNewNumber = false;
    } else if (waitingForNewNumber) {
        // 演算子入力後に数字を入力したら新しい数字として開始
        currentInput = num;
        waitingForNewNumber = false;
    } else if (currentInput === '0' || currentInput === 'エラー') {
        currentInput = num;
    } else {
        currentInput = currentInput + num;
    }
    updateDisplay();
}

function inputOperator(op) {
    if (justCalculated) {
        // 計算直後に演算子を押したら結果を使って継続
        expression = currentInput + ' ' + getOperatorSymbol(op) + ' ';
        justCalculated = false;
        waitingForNewNumber = true;
    } else if (expression && !waitingForNewNumber) {
        // 既に演算子が入力されていて、新しい数字が入力済みの場合は先に計算
        calculate();
        if (currentInput !== 'エラー') {
            expression = currentInput + ' ' + getOperatorSymbol(op) + ' ';
            waitingForNewNumber = true;
        }
    } else {
        expression = currentInput + ' ' + getOperatorSymbol(op) + ' ';
        waitingForNewNumber = true;
    }
    updateDisplay();
}

function getOperatorSymbol(op) {
    switch (op) {
        case '+': return '+';
        case '-': return '-';
        case '*': return '×';
        case '/': return '÷';
        default: return op;
    }
}

function calculate() {
    if (!expression || waitingForNewNumber) return;

    try {
        // 完全な計算式を作成
        const fullExpression = expression + currentInput;
        
        // 計算用の式を作成（×と÷を*と/に変換）
        const calcExpression = fullExpression.replace(/×/g, '*').replace(/÷/g, '/');
        
        // 安全な計算の実行
        const result = evaluateExpression(calcExpression);
        
        if (isNaN(result) || !isFinite(result)) {
            currentInput = 'エラー';
            expressionDisplay.textContent = '';
        } else {
            // 結果を適切な形式で表示
            currentInput = formatResult(result);
            // 完全な計算式を表示
            expressionDisplay.textContent = fullExpression + ' = ' + currentInput;
        }
        
        expression = '';
        justCalculated = true;
        waitingForNewNumber = false;
        updateDisplay();
    } catch (error) {
        currentInput = 'エラー';
        expression = '';
        expressionDisplay.textContent = '';
        updateDisplay();
    }
}

function evaluateExpression(expr) {
    // 安全な計算のため、手動でパースして計算
    try {
        // 空白を削除
        expr = expr.replace(/\s/g, '');
        
        // 基本的な四則演算のみを許可
        if (!/^[\d\.\+\-\*\/\(\)]+$/.test(expr)) {
            throw new Error('Invalid characters');
        }
        
        // 簡単な計算パーサー
        return parseExpression(expr);
    } catch (error) {
        throw new Error('Calculation error');
    }
}

function parseExpression(expr) {
    // シンプルな再帰下降パーサー
    let index = 0;
    
    function parseNumber() {
        let num = '';
        while (index < expr.length && (expr[index].match(/[\d\.]/))) {
            num += expr[index++];
        }
        return parseFloat(num);
    }
    
    function parseFactor() {
        if (expr[index] === '(') {
            index++; // skip '('
            const result = parseAddSub();
            index++; // skip ')'
            return result;
        }
        
        if (expr[index] === '-') {
            index++; // skip '-'
            return -parseFactor();
        }
        
        if (expr[index] === '+') {
            index++; // skip '+'
            return parseFactor();
        }
        
        return parseNumber();
    }
    
    function parseMulDiv() {
        let result = parseFactor();
        
        while (index < expr.length && (expr[index] === '*' || expr[index] === '/')) {
            const op = expr[index++];
            const right = parseFactor();
            
            if (op === '*') {
                result *= right;
            } else {
                if (right === 0) throw new Error('Division by zero');
                result /= right;
            }
        }
        
        return result;
    }
    
    function parseAddSub() {
        let result = parseMulDiv();
        
        while (index < expr.length && (expr[index] === '+' || expr[index] === '-')) {
            const op = expr[index++];
            const right = parseMulDiv();
            
            if (op === '+') {
                result += right;
            } else {
                result -= right;
            }
        }
        
        return result;
    }
    
    const result = parseAddSub();
    
    if (index < expr.length) {
        throw new Error('Unexpected character');
    }
    
    return result;
}

function formatResult(num) {
    // 小数点以下の桁数を適切に調整
    if (Number.isInteger(num)) {
        return num.toString();
    } else {
        return parseFloat(num.toFixed(10)).toString();
    }
}

function clearAll() {
    currentInput = '0';
    expression = '';
    justCalculated = false;
    waitingForNewNumber = false;
    expressionDisplay.textContent = '';
    updateDisplay();
}

function clearEntry() {
    currentInput = '0';
    updateDisplay();
}

function deleteLast() {
    if (currentInput === 'エラー' || justCalculated) {
        clearAll();
        return;
    }
    
    if (currentInput.length > 1) {
        currentInput = currentInput.slice(0, -1);
    } else {
        currentInput = '0';
    }
    updateDisplay();
}

// PWA インストール機能
let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById('installPrompt').style.display = 'block';
});

function installApp() {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then((choiceResult) => {
            deferredPrompt = null;
            document.getElementById('installPrompt').style.display = 'none';
        });
    }
}

// Service Worker 登録
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(err => {
        console.log('Service Worker registration failed:', err);
    });
}

// DOMが読み込まれた後に実行
document.addEventListener('DOMContentLoaded', function() {
    expressionDisplay = document.getElementById('expression');
    resultDisplay = document.getElementById('result');
    
    // ボタンのクリックイベントを設定
    document.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', function() {
            const action = this.getAttribute('data-action');
            const value = this.getAttribute('data-value');
            
            switch(action) {
                case 'number':
                    inputNumber(value);
                    break;
                case 'operator':
                    inputOperator(value);
                    break;
                case 'calculate':
                    calculate();
                    break;
                case 'clearAll':
                    clearAll();
                    break;
                case 'clearEntry':
                    clearEntry();
                    break;
                case 'deleteLast':
                    deleteLast();
                    break;
            }
        });
    });
    
    // キーボード入力サポート
    document.addEventListener('keydown', function(event) {
        const key = event.key;
        
        if (key >= '0' && key <= '9' || key === '.') {
            inputNumber(key);
        } else if (key === '+' || key === '-') {
            inputOperator(key);
        } else if (key === '*') {
            inputOperator('*');
        } else if (key === '/') {
            event.preventDefault();
            inputOperator('/');
        } else if (key === 'Enter' || key === '=') {
            calculate();
        } else if (key === 'Escape') {
            clearAll();
        } else if (key === 'Backspace') {
            deleteLast();
        }
    });

    // 初期表示
    updateDisplay();
});