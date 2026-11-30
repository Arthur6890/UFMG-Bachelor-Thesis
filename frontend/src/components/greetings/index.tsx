import React, { useState, useEffect } from 'react';
import styles from './styles.module.scss';

function greetingFor(hour: number) {
	if (hour >= 6 && hour < 12) return 'Bom dia';
	if (hour >= 12 && hour < 18) return 'Boa tarde';
	return 'Boa noite';
}

const Greetings: React.FC = () => {
	const [currentTime, setCurrentTime] = useState(new Date());

	useEffect(() => {
		const interval = setInterval(() => {
			setCurrentTime(new Date());
		}, 1000);

		return () => {
			clearInterval(interval);
		};
	}, []);

	return <h1 className={styles.main}>{`${greetingFor(currentTime.getHours())},`}</h1>;
};

export default Greetings;
