import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import * as Crypto from 'expo-crypto';

const { width, height } = Dimensions.get('window');

interface Circle {
    id: number;
    x: number;
    y: number;
    delay: number;
    radius: number;
    visible: boolean;
    tapped: boolean;
}

interface Props {
    seed: string;
    onComplete: (score: number) => void;
}

export default function ReactionFlash({ seed, onComplete }: Props) {
    const [circles, setCircles] = useState<Circle[]>([]);
    const [startTime, setStartTime] = useState(0);
    const [totalTime, setTotalTime] = useState(0);
    const [tappedCount, setTappedCount] = useState(0);

    useEffect(() => {
        generateCircles();
    }, [seed]);

    const generateCircles = () => {
        // Deterministic random number generator from seed
        const seededRandom = (index: number): number => {
            const hash = Crypto.digest(
                Crypto.CryptoDigestAlgorithm.SHA256,
                seed + index.toString()
            );
            // Convert first 8 chars of hex to number between 0 and 1
            const hexValue = parseInt(hash.substring(0, 8), 16);
            return hexValue / 0xffffffff;
        };

        const numCircles = 10;
        const generatedCircles: Circle[] = [];

        for (let i = 0; i < numCircles; i++) {
            generatedCircles.push({
                id: i,
                x: seededRandom(i * 4) * (width - 100) + 50,
                y: seededRandom(i * 4 + 1) * (height - 300) + 150,
                delay: seededRandom(i * 4 + 2) * 2000 + 500,
                radius: 40 + seededRandom(i * 4 + 3) * 20,
                visible: false,
                tapped: false,
            });
        }

        setCircles(generatedCircles);
        setStartTime(Date.now());

        // Show circles with delays
        generatedCircles.forEach((circle) => {
            setTimeout(() => {
                setCircles((prev) =>
                    prev.map((c) =>
                        c.id === circle.id ? { ...c, visible: true } : c
                    )
                );
            }, circle.delay);
        });
    };

    const handleTap = (circleId: number) => {
        setCircles((prev) =>
            prev.map((c) =>
                c.id === circleId ? { ...c, tapped: true, visible: false } : c
            )
        );

        const newTappedCount = tappedCount + 1;
        setTappedCount(newTappedCount);

        if (newTappedCount === circles.length) {
            const endTime = Date.now();
            const score = endTime - startTime;
            setTotalTime(score);
            setTimeout(() => onComplete(score), 500);
        }
    };

    return (
        <View style={styles.container}>
            {circles.map((circle) =>
                circle.visible && !circle.tapped ? (
                    <TouchableOpacity
                        key={circle.id}
                        style={[
                            styles.circle,
                            {
                                left: circle.x - circle.radius,
                                top: circle.y - circle.radius,
                                width: circle.radius * 2,
                                height: circle.radius * 2,
                                borderRadius: circle.radius,
                            },
                        ]}
                        onPress={() => handleTap(circle.id)}
                    />
                ) : null
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    circle: {
        position: 'absolute',
        backgroundColor: '#00D4AA',
        shadowColor: '#00D4AA',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
        elevation: 10,
    },
});
