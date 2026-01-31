import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  option: string;
  onSelect: (option: string) => void;
}

const QuizOption = ({ option, onSelect }: Props) => {
  return (
    <TouchableOpacity
      style={styles.optionButton}
      onPress={() => onSelect(option)}
    >
      <Text style={styles.optionText}>{option}</Text>
    </TouchableOpacity>
  );
};

export default React.memo(QuizOption); 

const styles = StyleSheet.create({
  optionButton: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10
  },
  optionText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600'
  }
});
