import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, PanResponder } from 'react-native';
import * as Crypto from 'expo-crypto';

interface StroopItem {
    id: number;
    word: string;
    color: string;
    correctDirection: string;
    isCongruent: boolean;
}

interface Props {
    seed: string;
    onComplete: (score: number) => void;
}

const COLORS = ['red', 'blue', 'green', 'yellow'];
const COLOR_VALUES: { [key: string]: string } = {
    red: '#FF4444',
    blue: '#4444FF',
    green: '#44FF44',
    yellow: '#FFFF44',
};
const DIRECTIONS = ['left', 'right', 'up', 'down'];

export default function StroopSwipe({ seed, onComplete }: Props) {
    const [items, setItems] = useState<StroopItem[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [startTime, setStartTime] = useState(0);
    const [mistakes, setMistakes] = useState(0);
    const [totalTime, setTotalTime] = useState(0);

    useEffect(() => {
        generateItems();
    }, [seed]);

    useEffect(() => {
        if (items.length > 0) {
            setStartTime(Date.now());
        }
    }, [items]);

    const generateItems = async () => {
        const seededRandom = async (index: number): Promise<number> => {
            const hash = await Crypto.digestStringAsync(
                Crypto.CryptoDigestAlgorithm.SHA256,
                seed + index.toString()
            );
            const hexValue = parseInt(hash.substring(0, 8), 16);
            return hexValue / 0xffffffff;
        };

        const numItems = 15;
        const generatedItems: StroopItem[] = [];

        for (let i = 0; i < numItems; i++) {
            const wordRandom = await seededRandom(i * 3);
            const colorRandom = await seededRandom(i * 3 + 1);
            const directionRandom = await seededRandom(i * 3 + 2);

            const wordIndex = Math.floor(wordRandom * COLORS.length);
            const colorIndex = Math.floor(colorRandom * COLORS.length);
            const directionIndex = Math.floor(directionRandom * DIRECTIONS.length);

            generatedItems.push({
                id: i,
                word: COLORS[wordIndex],
                color: COLORS[colorIndex],
                correctDirection: DIRECTIONS[directionIndex],
                isCongruent: wordIndex === colorIndex,
            });
        }

        setItems(generatedItems);
    };

    const panResponder = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderRelease: (evt, gestureState) => {
            const { dx, dy } = gestureState;
            const absX = Math.abs(dx);
            const absY = Math.abs(dy);

            let direction = '';
            if (absX > absY) {
                direction = dx > 0 ? 'right' : 'left';
            } else {
                direction = dy > 0 ? 'down' : 'up';
            }

            handleSwipe(direction);
        },
    });

    const handleSwipe = (direction: string) => {
        if (currentIndex >= items.length) return;

        const currentItem = items[currentIndex];

        // Check if swipe matches the COLOR (not the word)
        const isCorrect = direction === currentItem.correctDirection;

        if (!isCorrect) {
            setMistakes(mistakes + 1);
        }

        const nextIndex = currentIndex + 1;
        setCurrentIndex(nextIndex);

        if (nextIndex >= items.length) {
            const endTime = Date.now();
            const timeTaken = endTime - startTime;

            // Score: time + penalty for mistakes (300ms per mistake)
            const score = timeTaken + (mistakes * 300);
            setTotalTime(score);

            setTimeout(() => onComplete(score), 500);
        }
    };

    if (currentIndex >= items.length) {
        return (
            <View style={styles.container}>
                <Text style={styles.completeText}>Complete!</Text>
                <Text style={styles.scoreText}>Time: {totalTime}ms</Text>
            </View>
        );
    }

    const currentItem = items[currentIndex];

    return (
        <View style={styles.container} {...panResponder.panHandlers}>
            <View style={styles.header}>
                <Text style={styles.instruction}>
                    Swipe the direction of the COLOR
                </Text>
                <Text style={styles.progress}>
                    {currentIndex + 1} / {items.length}
                </Text>
            </View>

            <View style={styles.wordContainer}>
                <Text
                    style={[
                        styles.word,
                        { color: COLOR_VALUES[currentItem.color] },
                    ]}
                >
                    {currentItem.word.toUpperCase()}
                </Text>
            </View>

            <View style={styles.directionsContainer}>
                <Text style={styles.directionHint}>
                    Correct direction: {currentItem.correctDirection.toUpperCase()}
                </Text>
                <Text style={styles.hint}>
                    {currentItem.isCongruent ? '✅ Congruent' : '⚠️ Incongruent'}
                </Text>
            </View>

            <View style={styles.swipeIndicator}>
                <Text style={styles.swipeText}>👆 Swipe in any direction</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        justifyContent: 'center',
        padding: 20,
    },
    header: {
        position: 'absolute',
        top: 20,
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    instruction: {
        fontSize: 16,
        color: '#888',
        marginBottom: 8,
    },
    progress: {
        fontSize: 18,
        color: '#FFF',
        fontWeight: 'bold',
    },
    wordContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 60,
    },
    word: {
        fontSize: 72,
        fontWeight: 'bold',
        textShadowColor: 'rgba(255, 255, 255, 0.5)',
        textShadowOffset: { width: 0, height: 0 },
        textShadowRadius: 20,
    },
    directionsContainer: {
        alignItems: 'center',
        marginTop: 40,
    },
    directionHint: {
        fontSize: 14,
        color: '#00D4AA',
        marginBottom: 8,
    },
    hint: {
        fontSize: 12,
        color: '#666',
    },
    swipeIndicator: {
        position: 'absolute',
        bottom: 40,
        left: 0,
        right: 0,
        alignItems: 'center',
    },
    swipeText: {
        fontSize: 16,
        color: '#666',
    },
    completeText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#00D4AA',
        textAlign: 'center',
    },
    scoreText: {
        fontSize: 18,
        color: '#FFF',
        textAlign: 'center',
        marginTop: 16,
    },
});
