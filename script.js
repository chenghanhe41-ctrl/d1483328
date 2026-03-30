const BOARD_SIZE = 15;
let currentPlayer = 'black'; // 'black'（黑子）或 'white'（白子）
let boardState = []; // 儲存棋盤狀態
let isGameOver = false;

// 取得 DOM 元素
const boardElement = document.getElementById('board');
const currentPlayerText = document.getElementById('current-player');
const badgePiece = document.getElementById('badge-piece');
const gameOverPanel = document.getElementById('game-over-panel');
const winnerText = document.getElementById('winner-text');
const turnIndicator = document.getElementById('turn-indicator');
const restartBtn = document.getElementById('restart-btn');

// 星位座標（五子棋 15x15 棋盤預設焦點，以 0-indexed 表示）
const starPoints = [
    [3, 3], [3, 11], [11, 3], [11, 11], [7, 7]
];

// 初始化遊戲
function initGame() {
    boardElement.innerHTML = '';
    currentPlayer = 'black'; // 黑子先手
    isGameOver = false;
    
    // 初始化 15x15 空棋盤
    boardState = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
    
    // UI 重置
    gameOverPanel.classList.add('hidden');
    turnIndicator.style.display = 'flex';
    boardElement.style.pointerEvents = 'auto'; // 啟用棋盤互動
    
    updateStatusUI();

    // 產生棋盤 DOM 結構
    for (let i = 0; i < BOARD_SIZE; i++) {
        for (let j = 0; j < BOARD_SIZE; j++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.row = i;
            cell.dataset.col = j;
            
            // 加入星位（天元等參考點）標記
            if (starPoints.some(p => p[0] === i && p[1] === j)) {
                const star = document.createElement('div');
                star.style.width = '6px';
                star.style.height = '6px';
                star.style.background = 'var(--board-line)';
                star.style.borderRadius = '50%';
                star.style.position = 'absolute';
                star.style.top = '50%';
                star.style.left = '50%';
                star.style.transform = 'translate(-50%, -50%)';
                star.style.zIndex = '2';
                star.style.pointerEvents = 'none';
                cell.appendChild(star);
            }

            // 用於展示游標懸停提示的半透明「預覽棋子」
            const ghost = document.createElement('div');
            ghost.classList.add('ghost-piece');
            cell.appendChild(ghost);

            // 事件監聽事件
            cell.addEventListener('mousedown', handleCellClick);
            cell.addEventListener('mouseenter', () => handleCellHover(cell, true));
            cell.addEventListener('mouseleave', () => handleCellHover(cell, false));
            
            boardElement.appendChild(cell);
        }
    }
}

// 處理游標懸停（提示落子點）
function handleCellHover(cell, isEntering) {
    if (isGameOver || cell.classList.contains('has-piece')) return;
    
    const ghost = cell.querySelector('.ghost-piece');
    if (!ghost) return;

    if (isEntering) {
        ghost.style.opacity = '1';
        // 根據即將落子的一方顯示對應顏色的半透明影子
        ghost.style.background = currentPlayer === 'black' 
            ? 'rgba(0, 0, 0, 0.4)' 
            : 'rgba(255, 255, 255, 0.4)';
    } else {
        ghost.style.opacity = '0';
    }
}

// 處理用戶點擊落子
function handleCellClick(e) {
    if (isGameOver) return;
    
    // 確保找到具有 cell class 的正確節點
    let cell = e.target;
    while (cell && !cell.classList.contains('cell')) {
        cell = cell.parentElement;
    }
    
    // 以防非預期點擊或已被佔用
    if (!cell || cell.classList.contains('has-piece')) return;

    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);
    
    if (isNaN(row) || isNaN(col) || boardState[row][col] !== null) return;

    // 寫入內部狀態
    boardState[row][col] = currentPlayer;
    cell.classList.add('has-piece'); // 點擊位置加上 has-piece 防止重複覆寫
    
    // 落子後隱藏預覽棋
    const ghost = cell.querySelector('.ghost-piece');
    if (ghost) ghost.style.opacity = '0';
    
    // 渲染真實棋子
    const piece = document.createElement('div');
    piece.classList.add('piece', currentPlayer);
    cell.appendChild(piece);

    // 檢查是否有勝利者
    const winData = checkWin(row, col);
    if (winData) {
        handleWin(winData);
        return; // 遊戲結束
    }

    // 將回合交由另一玩家
    currentPlayer = currentPlayer === 'black' ? 'white' : 'black';
    updateStatusUI();
}

// 更新遊戲外觀狀態區 (當前輪到誰)
function updateStatusUI() {
    const isBlack = currentPlayer === 'black';
    currentPlayerText.textContent = isBlack ? '黑子' : '白子';
    // 動態修改文字外觀
    currentPlayerText.className = `player-name text-${currentPlayer}`;
    // 左側小圖示替換顏色
    badgePiece.className = `badge-piece ${currentPlayer}`;
}

// 處理遊戲獲勝結算
function handleWin(winData) {
    isGameOver = true;
    boardElement.style.pointerEvents = 'none'; // 禁用整個棋盤以防持續點擊
    
    // 修改介面面板顯示隱藏
    turnIndicator.style.display = 'none';
    gameOverPanel.classList.remove('hidden');
    
    const isBlack = currentPlayer === 'black';
    winnerText.textContent = `🎉 ${isBlack ? '黑子' : '白子'} 獲勝！`;
    
    // 高調標示致勝的五顆以上的相連棋子
    winData.pieces.forEach(([r, c]) => {
        const cellIndex = r * BOARD_SIZE + c;
        const cell = boardElement.children[cellIndex];
        const piece = cell.querySelector('.piece');
        if (piece) piece.classList.add('win-highlight');
    });
}

// 核心演算法：檢查五子連線狀態
function checkWin(row, col) {
    // 定義需檢查的四個方向：水平(右)、垂直(下)、右下斜、右上斜
    const directions = [
        [0, 1],   // 水平
        [1, 0],   // 垂直
        [1, 1],   // 右下對角
        [1, -1]   // 左下對角
    ];

    for (const [dr, dc] of directions) {
        let winningPieces = [[row, col]]; // 暫存這局相連的棋子座標
        
        // 往前正向探索
        let r = row + dr;
        let c = col + dc;
        while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && boardState[r][c] === currentPlayer) {
            winningPieces.push([r, c]);
            r += dr;
            c += dc;
        }

        // 往後反向探索
        r = row - dr;
        c = col - dc;
        while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && boardState[r][c] === currentPlayer) {
            winningPieces.push([r, c]);
            r -= dr;
            c -= dc;
        }

        // 若大於等於5個，代表已獲勝返回結果
        if (winningPieces.length >= 5) {
            return { pieces: winningPieces };
        }
    }
    return null; // 若尚未獲勝返回 null
}

// 重新開始機制
restartBtn.addEventListener('click', initGame);

// 頁面載入後自動啟動遊戲
initGame();
