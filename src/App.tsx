import { useCallback, useEffect, useState } from "react";
import "./App.css";
import axios from "axios";

function App() {
  const [words, setWords] = useState<{ player1: string[]; player2: string[] }>(
    { player1: [], player2: [] }
  );
  const [word, setWord] = useState("");
  const [turn, setTurn] = useState<1 | 2>(1);
  const [scores, setScores] = useState({ player1: 0, player2: 0 });
  const [error, setError] = useState("");
  const [timer, setTimer] = useState(15);
  const [lastChar, setLastChar] = useState("");

  // New: global game timer (2 minutes)
  const [gameTime, setGameTime] = useState(120); // seconds
  const [gameOver, setGameOver] = useState(false);
  const [resultMessage, setResultMessage] = useState("");

  // single interval that decrements per-turn timer (only while game active)
  useEffect(() => {
    if (gameOver) return;
    const countdown = setInterval(() => {
      setTimer((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(countdown);
  }, [gameOver]);

  // global game timer
  useEffect(() => {
    if (gameOver) return;
    const globalCountdown = setInterval(() => {
      setGameTime((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(globalCountdown);
  }, [gameOver]);

  // react to per-turn timer reaching 0
  useEffect(() => {
    if (gameOver) return;
    if (timer === 0) {
      handleInvalidWord();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer, gameOver]);


  useEffect(() => {
    if (gameTime === 0 && !gameOver) {
      endGameByTime();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameTime]);

  const handleInvalidWord = useCallback(() => {
    if (gameOver) return;
    setScores((prev) => ({
      ...prev,
      [`player${turn}` as keyof typeof prev]:
        prev[`player${turn}` as keyof typeof prev] - 1,
    }));

    setTurn((t) => (t === 1 ? 2 : 1));
    setTimer(12);
    setError("");
  }, [turn, gameOver]);

  const endGameByTime = () => {
    setGameOver(true);
    // determine winner by score
    if (scores.player1 > scores.player2) {
      setResultMessage("Player 1 wins!");
    } else if (scores.player2 > scores.player1) {
      setResultMessage("Player 2 wins!");
    } else {
      setResultMessage("It's a draw!");
    }
  };

  const handleQuit = (player: number) => {
    if (gameOver) return;
    const other = player === 1 ? 2 : 1;
    setGameOver(true);
    setResultMessage(`Player ${other} wins — Player ${player} quit`);
  };

  const validateWord = async (w: string) => {
    try {
      const { data } = await axios.get(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${w}`
      );
      return Array.isArray(data) && data.length > 0;
    } catch {
      return false;
    }
  };

  const handleWordSubmit = async () => {
    if (gameOver) return;

    if (!word || word.trim().length < 4) {
      setError("Word must contain at least 4 characters");
      return;
    }

    const currentKey = `player${turn}` as "player1" | "player2";
    const opponentKey = `player${turn === 1 ? 2 : 1}` as "player1" | "player2";

    const wordsOfCurrent = words[currentKey];
    const wordsOfOpponent = words[opponentKey];

    // if opponent has words, ensure first char matches opponent's last char
    if (wordsOfOpponent.length > 0) {
      const opponentLast = wordsOfOpponent[wordsOfOpponent.length - 1];
      if (word[0].toLowerCase() !== opponentLast.slice(-1).toLowerCase()) {
        setScores((prev) => ({
          ...prev,
          [`player${turn}` as keyof typeof prev]:
            prev[`player${turn}` as keyof typeof prev] - 1,
        }));
        setWord("");
        setError("First character must match opponent's last character");
        return;
      }
    }

    // prevent reuse
    if (wordsOfCurrent.includes(word)) {
      setWord("");
      setError("You already used this word. Choose another.");
      return;
    }

    // validate via API
    const isValid = await validateWord(word);
    if (!isValid) {
      setError("Word is invalid.");
      setWord("");
      return;
    }

    // success: record word and update state
    setWords((prev) => ({ ...prev, [currentKey]: [...prev[currentKey], word] }));
    setScores((prev) => ({
      ...prev,
      [`player${turn}` as keyof typeof prev]:
        prev[`player${turn}` as keyof typeof prev] + 1,
    }));

    // update last char for next player's placeholder
    setLastChar(word.slice(-1));

    // reset input, timer and switch turn
    setWord("");
    setTimer(12);
    setTurn((t) => (t === 1 ? 2 : 1));
    setError("");
  };

  const resetGame = () => {
    setWords({ player1: [], player2: [] });
    setWord("");
    setTurn(1);
    setScores({ player1: 0, player2: 0 });
    setError("");
    setTimer(12);
    setLastChar("");
    setGameTime(120);
    setGameOver(false);
    setResultMessage("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-3xl bg-white/5 backdrop-blur-md rounded-2xl p-6 shadow-lg border border-white/10">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">Shiritori — Simple</h1>
          <div className="text-sm text-gray-300">
            Turn timer: 12s • Game time:{" "}
            {Math.floor(gameTime / 60)}:{String(gameTime % 60).padStart(2, "0")}
          </div>
        </header>

        {gameOver && (
          <div className="mb-4 p-4 rounded bg-indigo-700/30 text-white text-center">
            <strong>Game over:</strong> {resultMessage}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          {[1, 2].map((p) => (
            <section
              key={p}
              className={`rounded-lg p-4 flex flex-col justify-between h-64 ${
                turn === p ? "ring-2 ring-indigo-400 bg-white/6" : "bg-white/3"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">Player {p}</h2>
                  <div className="text-2xl font-bold text-white">
                    {scores[`player${p}` as keyof typeof scores]}
                  </div>
                </div>

                {turn === p && (
                  <div className="mt-3">
                    <div
                      className={`inline-block px-3 py-1 rounded-full text-sm ${
                        timer < 4
                          ? "bg-red-500 text-white"
                          : "bg-green-500 text-white"
                      }`}
                    >
                      {timer}s
                    </div>

                    <input
                      className="w-full mt-3 p-2 rounded-md bg-transparent border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      value={word}
                      onChange={(e) => setWord(e.target.value)}
                      placeholder={
                        lastChar
                          ? `Start with '${lastChar}'`
                          : "Enter a 4+ letter word"
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          void handleWordSubmit();
                        }
                      }}
                      disabled={gameOver}
                    />
                    {error && (
                      <p className="text-sm text-red-400 mt-2">{error}</p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm text-gray-300">Word history</h4>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleQuit(p)}
                      className="px-2 py-1 text-xs rounded bg-red-600 hover:bg-red-500 text-white"
                      disabled={gameOver}
                    >
                      Quit
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {words[`player${p}` as keyof typeof words].length === 0 && (
                    <span className="text-sm text-gray-400">— no words yet —</span>
                  )}
                  {words[`player${p}` as keyof typeof words].map((w) => (
                    <span
                      key={w}
                      className="px-2 py-1 rounded bg-white/6 text-sm text-white"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>

        <footer className="mt-6 flex items-center justify-between">
          <div className="text-sm text-gray-300">
            Rules: First player can start with any valid 4+ letter word. Next player
            must start with previous word's last character. Game lasts 2 minutes.
          </div>
          <div className="flex gap-3">
            <button
              onClick={resetGame}
              className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              Reset
            </button>
            <button
              onClick={() => alert("Nice play!")}
              className="px-4 py-2 rounded-md bg-transparent border border-white/10 text-white"
            >
              Help
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default App;
