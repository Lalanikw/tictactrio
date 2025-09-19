import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';

export default function GameScreen() {
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [currentPlayer, setCurrentPlayer] = useState<'X' | 'O'>('X');
  const [gamePhase, setGamePhase] = useState<'placing' | 'moving'>('placing');
  const [selectedPiece, setSelectedPiece] = useState<number | null>(null);
  const [placedPieces, setPlacedPieces] = useState({ X: 0, O: 0 });
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [gameLevel, setGameLevel] = useState(1);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);

  // Adjacent squares mapping for Level 2
  const adjacentSquares: { [key: number]: number[] } = {
    0: [1, 3, 4],
    1: [0, 2, 3, 4, 5],
    2: [1, 4, 5],
    3: [0, 1, 4, 6, 7],
    4: [0, 1, 2, 3, 5, 6, 7, 8],
    5: [1, 2, 4, 7, 8],
    6: [3, 4, 7],
    7: [3, 4, 5, 6, 8],
    8: [4, 5, 7]
  };

  const isValidMove = (fromPos: number, toPos: number): boolean => {
    if (gameLevel === 1) {
      return true;
    } else {
      return adjacentSquares[fromPos]?.includes(toPos) || false;
    }
  };

  const checkWinner = (board: (string | null)[]): { winner: string | null; line: number[] | null } => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    
    for (let line of lines) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }
    return { winner: null, line: null };
  };

  const getEmptySquares = (board: (string | null)[]): number[] => {
    return board.map((cell, index) => cell === null ? index : null).filter(val => val !== null) as number[];
  };

  const getPlayerPieces = (board: (string | null)[], player: string): number[] => {
    return board.map((cell, index) => cell === player ? index : null).filter(val => val !== null) as number[];
  };

  // AI Functions
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  const canWin = (board: (string | null)[], player: string): number | null => {
    for (let line of lines) {
      const [a, b, c] = line;
      const lineValues = [board[a], board[b], board[c]];
      const playerCount = lineValues.filter(val => val === player).length;
      const emptyCount = lineValues.filter(val => val === null).length;
      
      if (playerCount === 2 && emptyCount === 1) {
        return line.find(pos => board[pos] === null) || null;
      }
    }
    return null;
  };

  const evaluatePosition = (board: (string | null)[], player: string): number => {
    let score = 0;
    const opponent = player === 'X' ? 'O' : 'X';
    
    for (let line of lines) {
      const [a, b, c] = line;
      const lineValues = [board[a], board[b], board[c]];
      const playerCount = lineValues.filter(val => val === player).length;
      const opponentCount = lineValues.filter(val => val === opponent).length;
      
      if (opponentCount === 0) {
        if (playerCount === 3) score += 1000;
        else if (playerCount === 2) score += 50;
        else if (playerCount === 1) score += 5;
      }
      if (playerCount === 0) {
        if (opponentCount === 2) score -= 50;
        else if (opponentCount === 1) score -= 5;
      }
    }
    return score;
  };

  const findBestPlacement = (board: (string | null)[], player: string): number => {
    const emptySquares = getEmptySquares(board);
    const opponent = player === 'X' ? 'O' : 'X';
    
    const winMove = canWin(board, player);
    if (winMove !== null) return winMove;
    
    const blockMove = canWin(board, opponent);
    if (blockMove !== null) return blockMove;
    
    let bestPos = emptySquares[0];
    let bestScore = -Infinity;
    
    for (let pos of emptySquares) {
      const testBoard = [...board];
      testBoard[pos] = player;
      
      let score = evaluatePosition(testBoard, player);
      
      if (pos === 4) score += 12;
      else if ([0, 2, 6, 8].includes(pos)) score += 8;
      else score += 3;
      
      if (score > bestScore) {
        bestScore = score;
        bestPos = pos;
      }
    }
    
    return bestPos;
  };

  const makeAIMove = (): void => {
    setIsAIThinking(true);
    
    setTimeout(() => {
      if (gamePhase === 'placing') {
        const movePos = findBestPlacement(board, 'O');
        
        if (movePos !== null) {
          const newBoard = [...board];
          newBoard[movePos] = 'O';
          setBoard(newBoard);
          
          const newPlacedPieces = { ...placedPieces };
          newPlacedPieces.O++;
          setPlacedPieces(newPlacedPieces);
          
          if (newPlacedPieces.X === 3 && newPlacedPieces.O === 3) {
            setGamePhase('moving');
          }
          
          setCurrentPlayer('X');
        }
      } else {
        const aiPieces = getPlayerPieces(board, 'O');
        let bestFromPos: number | null = null;
        let bestToPos: number | null = null;
        let bestScore = -Infinity;
        
        for (let piecePos of aiPieces) {
          const allPossibleMoves = getEmptySquares(board);
          const possibleMoves = gameLevel === 1 ? allPossibleMoves :
                               allPossibleMoves.filter((pos: number) => isValidMove(piecePos, pos));
          
          if (possibleMoves.length === 0) continue;
          
          for (let toPos of possibleMoves) {
            const testBoard = [...board];
            testBoard[piecePos] = null;
            testBoard[toPos] = 'O';
            
            let score = 0;
            
            const result = checkWinner(testBoard);
            if (result.winner === 'O') {
              score = 10000;
            } else {
              score = evaluatePosition(testBoard, 'O');
              
              if (toPos === 4) score += 10;
              else if ([0, 2, 6, 8].includes(toPos)) score += 6;
              else score += 2;
              
              if (gameLevel === 2) {
                const mobility = adjacentSquares[toPos]?.filter((pos: number) => board[pos] === null).length || 0;
                score += mobility * 2;
              }
            }
            
            score += (Math.random() - 0.5) * 4;
            
            if (score > bestScore) {
              bestScore = score;
              bestFromPos = piecePos;
              bestToPos = toPos;
            }
          }
        }
        
        if (bestFromPos !== null && bestToPos !== null) {
          const newBoard = [...board];
          newBoard[bestFromPos] = null;
          newBoard[bestToPos] = 'O';
          setBoard(newBoard);
        }
        
        setCurrentPlayer('X');
      }
      
      setIsAIThinking(false);
    }, Math.random() * 800 + 1000);
  };

  useEffect(() => {
    const gameResult = checkWinner(board);
    if (gameResult.winner && gameResult.line) {
      setWinningLine(gameResult.line);
    }
  }, [board]);

  useEffect(() => {
    const gameResult = checkWinner(board);
    if (currentPlayer === 'O' && !gameResult.winner && !isAIThinking) {
      makeAIMove();
    }
  }, [currentPlayer, gamePhase, gameLevel]);

  const handleCellPress = (index: number): void => {
    const gameResult = checkWinner(board);
    if (gameResult.winner || currentPlayer === 'O' || isAIThinking) return;

    if (gamePhase === 'placing') {
      if (board[index] || placedPieces.X >= 3) return;
      
      const newBoard = [...board];
      newBoard[index] = 'X';
      setBoard(newBoard);
      
      const newPlacedPieces = { ...placedPieces };
      newPlacedPieces.X++;
      setPlacedPieces(newPlacedPieces);
      
      if (newPlacedPieces.X === 3 && newPlacedPieces.O === 3) {
        setGamePhase('moving');
      }
      
      setCurrentPlayer('O');
    } else {
      if (board[index] === 'X') {
        setSelectedPiece(index);
      } else if (board[index] === null && selectedPiece !== null) {
        if (isValidMove(selectedPiece, index)) {
          const newBoard = [...board];
          newBoard[selectedPiece] = null;
          newBoard[index] = 'X';
          setBoard(newBoard);
          setSelectedPiece(null);
          setCurrentPlayer('O');
        }
      }
    }
  };

  const resetGame = (): void => {
    setBoard(Array(9).fill(null));
    setCurrentPlayer('X');
    setGamePhase('placing');
    setSelectedPiece(null);
    setPlacedPieces({ X: 0, O: 0 });
    setIsAIThinking(false);
    setWinningLine(null);
  };

  const winner = checkWinner(board).winner;
  
  const getStatusText = (): string => {
    if (winner) {
      return winner === 'X' ? 'You win! 🎉' : 'AI wins! 🤖';
    }
    if (isAIThinking) {
      return 'AI is thinking... 🤔';
    }
    if (currentPlayer === 'O') {
      return "AI's turn";
    }
    if (gamePhase === 'placing') {
      const remaining = 3 - placedPieces.X;
      return `Your turn: Place ${remaining} more piece${remaining !== 1 ? 's' : ''}`;
    }
    if (selectedPiece !== null) {
      const movementRule = gameLevel === 1 ? 'anywhere' : 'to adjacent squares only';
      return `Your turn: Move selected piece ${movementRule}`;
    }
    const movementRule = gameLevel === 1 ? '' : ' (adjacent moves only)';
    return `Your turn: Select a piece to move${movementRule}`;
  };

  const getLevelDescription = (): string => {
    if (gameLevel === 1) {
      return 'Level 1: Pieces can teleport anywhere';
    } else {
      return 'Level 2: Pieces can only move to adjacent squares';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f3f4f6" />
      <View style={styles.gameContainer}>
        <Text style={styles.title}>Tic Tac Toe - Trio</Text>

        {/* Level Selection */}
        <View style={styles.levelContainer}>
          <View style={styles.levelButtons}>
            <TouchableOpacity
              onPress={() => setGameLevel(1)}
              style={[
                styles.levelButton,
                gameLevel === 1 ? styles.levelButtonActive : styles.levelButtonInactive
              ]}
              disabled={gamePhase === 'moving' || placedPieces.X > 0 || placedPieces.O > 0}
            >
              <Text style={[
                styles.levelButtonText,
                gameLevel === 1 ? styles.levelButtonTextActive : styles.levelButtonTextInactive
              ]}>
                Level 1
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              onPress={() => setGameLevel(2)}
              style={[
                styles.levelButton,
                gameLevel === 2 ? styles.levelButtonActive : styles.levelButtonInactive
              ]}
              disabled={gamePhase === 'moving' || placedPieces.X > 0 || placedPieces.O > 0}
            >
              <Text style={[
                styles.levelButtonText,
                gameLevel === 2 ? styles.levelButtonTextActive : styles.levelButtonTextInactive
              ]}>
                Level 2
              </Text>
            </TouchableOpacity>
          </View>
          
          <Text style={styles.levelDescription}>{getLevelDescription()}</Text>
        </View>
        
        {/* Status */}
        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>{getStatusText()}</Text>
          <Text style={styles.phaseText}>
            Phase: {gamePhase === 'placing' ? 'Placing pieces' : 'Moving pieces'}
          </Text>
        </View>

        {/* Game Board */}
        <View style={styles.boardContainer}>
          <View style={styles.boardShadow}>
            <View style={styles.board}>
              {board.map((cell, index) => {
                const isValidMoveTarget = selectedPiece !== null && 
                                        board[index] === null && 
                                        gameLevel === 2 && 
                                        isValidMove(selectedPiece, index);
                
                const isWinningCell = winningLine && winningLine.includes(index);
                
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.cell,
                      cell ? styles.cellFilled : styles.cellEmpty,
                      selectedPiece === index ? styles.cellSelected : null,
                      isValidMoveTarget ? styles.cellValidMove : null,
                      isWinningCell ? styles.cellWinning : null,
                      currentPlayer === 'O' || isAIThinking ? styles.cellDisabled : null
                    ]}
                    onPress={() => handleCellPress(index)}
                    disabled={winner !== null || currentPlayer === 'O' || isAIThinking}
                  >
                    <Text style={[
                      styles.cellText,
                      cell === 'X' ? styles.cellTextX : cell === 'O' ? styles.cellTextO : null,
                      isWinningCell ? styles.cellTextWinning : null
                    ]}>
                      {cell === 'X' ? '🔵' : cell === 'O' ? '🔴' : (isValidMoveTarget ? '⚡' : '')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Score Display */}
        <View style={styles.scoreContainer}>
          <View style={styles.playerCard}>
            <Text style={styles.playerIcon}>🔵</Text>
            <View>
              <Text style={styles.playerName}>You</Text>
              <Text style={styles.playerScore}>
                {gamePhase === 'placing' ? `${3 - placedPieces.X} left` : '3 pieces'}
              </Text>
            </View>
          </View>
          
          <View style={styles.vsContainer}>
            <Text style={styles.vsText}>VS</Text>
          </View>
          
          <View style={styles.playerCard}>
            <Text style={styles.playerIcon}>🔴</Text>
            <View>
              <Text style={styles.playerName}>AI {isAIThinking && '🤔'}</Text>
              <Text style={styles.playerScore}>
                {gamePhase === 'placing' ? `${3 - placedPieces.O} left` : '3 pieces'}
              </Text>
            </View>
          </View>
        </View>

        {/* Reset Button */}
        <TouchableOpacity onPress={resetGame} style={styles.resetButton}>
          <Text style={styles.resetButtonText}>New Game</Text>
        </TouchableOpacity>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>How to play:</Text>
          <Text style={styles.instructionsText}>1. Choose your level before placing pieces</Text>
          <Text style={styles.instructionsText}>2. You and AI each place 3 pieces</Text>
          <Text style={styles.instructionsText}>3. Then take turns moving pieces</Text>
          <Text style={styles.instructionsText}>4. First to get 3 in a row wins!</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  gameContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#ffffff',
    margin: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 20,
  },
  levelContainer: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    width: '100%',
  },
  levelButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  levelButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 80,
  },
  levelButtonActive: {
    backgroundColor: '#3b82f6',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  levelButtonInactive: {
    backgroundColor: '#e5e7eb',
  },
  levelButtonText: {
    textAlign: 'center',
    fontWeight: '600',
  },
  levelButtonTextActive: {
    color: '#ffffff',
  },
  levelButtonTextInactive: {
    color: '#374151',
  },
  levelDescription: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
  statusContainer: {
    marginBottom: 24,
    alignItems: 'center',
  },
  statusText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    textAlign: 'center',
  },
  phaseText: {
    fontSize: 14,
    color: '#6b7280',
  },
  boardContainer: {
    marginBottom: 24,
    alignItems: 'center',
  },
  boardShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
    borderRadius: 16,
  },
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 280,
    height: 280,
    backgroundColor: '#3b82f6',
    padding: 8,
    borderRadius: 16,
  },
  cell: {
    width: 84,
    height: 84,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cellEmpty: {
    backgroundColor: '#e0e7ff',
  },
  cellFilled: {
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cellSelected: {
    backgroundColor: '#dbeafe',
    borderColor: '#3b82f6',
    borderWidth: 3,
    transform: [{ scale: 1.05 }],
  },
  cellValidMove: {
    backgroundColor: '#dcfce7',
    borderColor: '#22c55e',
    borderWidth: 3,
  },
  cellWinning: {
    backgroundColor: '#fef3c7',
    borderColor: '#f59e0b',
    borderWidth: 4,
    transform: [{ scale: 1.05 }],
    shadowColor: '#f59e0b',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  cellDisabled: {
    opacity: 0.7,
  },
  cellText: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  cellTextX: {
    color: '#3b82f6',
  },
  cellTextO: {
    color: '#ef4444',
  },
  cellTextWinning: {
    transform: [{ scale: 1.1 }],
    textShadowColor: '#f59e0b',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 4,
  },
  scoreContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 12,
    flex: 1,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  playerIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  playerName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1f2937',
  },
  playerScore: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  vsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#374151',
    borderRadius: 20,
    width: 40,
    height: 40,
    marginHorizontal: 8,
  },
  vsText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 12,
  },
  resetButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 24,
    width: '100%',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  resetButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  instructions: {
    alignItems: 'center',
  },
  instructionsTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#6b7280',
    marginBottom: 4,
  },
  instructionsText: {
    fontSize: 11,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 16,
  },
});