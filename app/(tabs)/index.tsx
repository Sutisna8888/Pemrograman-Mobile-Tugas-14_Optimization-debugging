import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  query,
  updateDoc,
  where
} from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import QuizOption from '../../src/components/QuizOption';
import { auth, db } from '../../src/config/firebaseConfig';


const QUESTION_LIMIT = 10;

export default function HomeScreen() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [playerName, setPlayerName] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [topScore, setTopScore] = useState(0);

  useEffect(() => {
    const fetchQuestions = async () => {
      try {


        const q = query(
          collection(db, 'quizzes'),
          limit(QUESTION_LIMIT) 
        );

        const snapshot = await getDocs(q);



        const data: any[] = [];
        snapshot.forEach(doc => {
          data.push({ id: doc.id, ...doc.data() });
        });

        setQuestions(data);
      } catch (error) {
        console.error('Firestore Error:', error);
        Alert.alert('Error', 'Gagal mengambil soal.');
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, []);

  const fetchMyHighScore = async () => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    try {
      const q = query(
        collection(db, 'scores'),
        where('userId', '==', userId)
      );
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        setTopScore(snapshot.docs[0].data().score);
      }
    } catch (err) {

    }
  };

  useEffect(() => {
    fetchMyHighScore();
  }, []);


  const handleAnswer = useCallback(
    (selectedOption: string) => {
      const currentQuiz = questions[currentQuestionIndex];



      if (selectedOption === currentQuiz.correctAnswer) {
        setScore(prev => prev + 10);
        Alert.alert('Benar', 'Jawaban kamu tepat');
      } else {
        Alert.alert(
          'Salah',
          `Jawaban benar: ${currentQuiz.correctAnswer}`
        );
      }

      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
      } else {
        setIsFinished(true);
      }
    },
    [questions, currentQuestionIndex]
  );

  const restartQuiz = () => {
    setScore(0);
    setCurrentQuestionIndex(0);
    setIsFinished(false);
    setIsSaved(false);
  };

  const saveScoreToFirebase = async () => {
    const nameToSave = playerName || auth.currentUser?.email;
    const userId = auth.currentUser?.uid;

    if (!userId || !nameToSave) {
      Alert.alert('Error', 'Login & isi nama dulu');
      return;
    }

    setLoading(true);
    try {
      const q = query(
        collection(db, 'scores'),
        where('userId', '==', userId)
      );
      const snapshot = await getDocs(q);

      if (!snapshot.empty) {
        const docRef = snapshot.docs[0];
        const oldScore = docRef.data().score;

        if (score > oldScore) {
          await updateDoc(doc(db, 'scores', docRef.id), {
            score,
            name: nameToSave,
            waktu: new Date()
          });
          setTopScore(score);
          Alert.alert('🏆 Rekor Baru!', `Skor: ${score}`);
        }
      } else {
        await addDoc(collection(db, 'scores'), {
          userId,
          name: nameToSave,
          score,
          waktu: new Date()
        });
        setTopScore(score);
      }

      setIsSaved(true);
    } catch (error) {
      Alert.alert('Error', 'Gagal simpan skor');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
        <Text>Memuat soal...</Text>
      </View>
    );
  }

  if (questions.length === 0) {
    return (
      <View style={styles.container}>
        <Text>Tidak ada soal.</Text>
      </View>
    );
  }

  if (isFinished) {
    return (
      <View style={styles.container}>
        <Text style={styles.header}>Kuis Selesai</Text>
        <Text style={styles.scoreNumber}>{score}</Text>

        {!isSaved && (
          <>
            <TextInput
              style={styles.input}
              placeholder="Nama kamu"
              value={playerName}
              onChangeText={setPlayerName}
            />
            <TouchableOpacity
              style={styles.buttonSave}
              onPress={saveScoreToFirebase}
            >
              <Text style={styles.buttonText}>Simpan Skor</Text>
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity
          style={styles.buttonReset}
          onPress={restartQuiz}
        >
          <Text style={styles.buttonText}>Main Lagi</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const currentQuiz = questions[currentQuestionIndex];

  return (
    <View style={styles.container}>
      <Text style={styles.topScore}>🏆 High Score: {topScore}</Text>
      <Text>
        Soal {currentQuestionIndex + 1} / {questions.length}
      </Text>

      <Text style={styles.questionText}>{currentQuiz.question}</Text>

      {currentQuiz.options.map((option: string) => (
        <QuizOption
          key={option}
          option={option}
          onSelect={handleAnswer}
        />
      ))}

      <Text>Skor: {score}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center' },
  header: { fontSize: 26, fontWeight: 'bold', textAlign: 'center' },
  questionText: { fontSize: 20, fontWeight: 'bold', marginVertical: 10 },
  scoreNumber: { fontSize: 50, textAlign: 'center' },
  input: { borderWidth: 1, padding: 10, marginVertical: 10 },
  buttonSave: { backgroundColor: '#FF9800', padding: 15 },
  buttonReset: { backgroundColor: '#4CAF50', padding: 15 },
  buttonText: { color: 'white', textAlign: 'center' },
  topScore: { textAlign: 'right', fontWeight: 'bold' }
});
