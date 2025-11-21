import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import * as Crypto from 'expo-crypto';

interface Props {
    seed: string;
    onComplete: (score: number) => void;
}

const COLORS = ['#FF4444', '#4444FF', '#44FF44', '#FFFF44', '#FF44FF', '#44FFFF'];
const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Cyan'];

export default function PatternRush({ seed, onComplete }: Props) {
    const [sequence, setSequence] = useState<number[]>([]);
    const [userSequence, setUserSequence] = useState<number[]>([]);
    const [showingPattern, setShowingPattern] = useState(true);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [startTime, setStartTime] = useState(0);
    const [mistakes, setMistakes] = useState(0);

    useEffect(() => {
        generateSequence();
    }, [seed]);

    useEffect(() => {
        if (showingPattern && sequence.length > 0) {
            showPattern();
        }
    }, [sequence, showingPattern]);

    const generateSequence = async () => {
        const seededRandom = async (index: number): Promise<number> => {
            const hash = await Crypto.digestStringAsync(
                Crypto.CryptoDigestAlgorithm.SHA256,
                seed + index.toString()
            );
            const hexValue = parseInt(hash.substring(0, 8), 16);
            return hexValue / 0xffffffff;
        };

        const sequenceLength = 8;
        const generatedSequence: number[] = [];

        for (let i = 0; i < sequenceLength; i++) {
            const random = await seededRandom(i);
            const colorIndex = Math.floor(random * COLORS.length);
            generatedSequence.push(colorIndex);
        }

        setSequence(generatedSequence);
    };

    const showPattern = () => {
        let index = 0;
        const interval = setInterval(() => {
            setCurrentIndex(index);
            index++;

            if (index >= sequence.length) {
                clearInterval(interval);
                setTimeout(() => {
                    setShowingPattern(false);
                    setCurrentIndex(-1);
                    setStartTime(Date.now());
                }, 1000);
            }
        }, 600);
    };

    const handleColorPress = (colorIndex: number) => {
        if (showingPattern) return;

        const newUserSequence = [...userSequence, colorIndex];
        setUserSequence(newUserSequence);

        // Check if correct
        const currentStep = newUserSequence.length - 1;
        if (sequence[currentStep] !== colorIndex) {
            setMistakes(mistakes + 1);
        }

        // Check if complete
        if (newUserSequence.length === sequence.length) {
            const endTime = Date.now();
            const timeTaken = endTime - startTime;

            // Score: time + penalty for mistakes (500ms per mistake)
            const score = timeTaken + (mistakes * 500);

            setTimeout(() => onComplete(score), 500);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>
                    {showingPattern ? 'Watch the pattern!' : 'Repeat the pattern!'}
                </Text>
                <Text style={styles.progress}>
                    {showingPattern
                        ? `${currentIndex + 1} / ${sequence.length}`
                        : `${userSequence.length} / ${sequence.length}`
                    }
                </Text>
            </View>

            {showingPattern && currentIndex >= 0 && (
                <View style={styles.displayContainer}>
                    <View
                        style={[
                            styles.displayCircle,
                            { backgroundColor: COLORS[sequence[currentIndex]] },
                        ]}
                    />
                    <Text style={styles.displayText}>
                        {COLOR_NAMES[sequence[currentIndex]]}
                    </Text>
                </View>
            )}

            {!showingPattern && (
                <View style={styles.gridContainer}>
                    {COLORS.map((color, index) => (
                        <TouchableOpacity
                            key={index}
                            style={[styles.colorButton, { backgroundColor: color }]}
                            onPress={() => handleColorPress(index)}
                        >
                            <Text style={styles.colorText}>{COLOR_NAMES[index]}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        padding: 20,
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#FFF',
        marginBottom: 12,
    },
    progress: {
        fontSize: 18,
        color: '#888',
    },
    displayContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    displayCircle: {
        width: 150,
        height: 150,
        borderRadius: 75,
        marginBottom: 20,
        shadowColor: '#FFF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 20,
        elevation: 10,
    },
    displayText: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#FFF',
    },
    gridContainer: {
        flex: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-around',
        alignContent: 'center',
    },
    colorButton: {
        width: '45%',
        aspectRatio: 1,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginVertical: 8,
        shadowColor: '#FFF',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    colorText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000',
    },
});
