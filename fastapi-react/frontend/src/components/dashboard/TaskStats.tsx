
import { Card, Grid, Heading, Text, VStack } from '@chakra-ui/react'

import type { TaskStats as TaskStatsType } from '../../services/dashboardService'


interface Props {
    stats: TaskStatsType
}


export default function TaskStats({ stats }: Props) {
    const taskStats = [
        { label: 'Totali', value: stats.total },
        { label: 'Da fare', value: stats.todo },
        { label: 'In corso', value: stats.in_progress },
        { label: 'Completate', value: stats.completed },
        { label: 'Scadute', value: stats.overdue },
        { label: 'In scadenza', value: stats.due_soon },
    ]

    const priorityStats = [
        { label: 'Bassa', value: stats.by_priority.low },
        { label: 'Media', value: stats.by_priority.medium },
        { label: 'Alta', value: stats.by_priority.high },
    ]

    return (
        <VStack align="stretch" gap={4}>
            <Heading size="lg">
                Attività
            </Heading>

            <Grid
                templateColumns={{
                    base: 'repeat(2, minmax(0, 1fr))',
                    sm: 'repeat(3, minmax(0, 1fr))',
                    xl: 'repeat(6, minmax(0, 1fr))',
                }}
                gap={{ base: 2, md: 3 }}
                width="100%"
            >

                {taskStats.map((stat) => (
                    <Card.Root key={stat.label} className="dashboard-stat-card" minW="0">
                        <Card.Body gap={1} p={{ base: 2, md: 3 }}>
                            <Text
                                color="fg.muted"
                                fontSize={{ base: 'xs', md: 'sm' }}
                                overflowWrap="anywhere"
                            >
                                {stat.label}
                            </Text>

                            <Heading size={{ base: 'md', md: 'lg' }}>
                                {stat.value}
                            </Heading>
                        </Card.Body>
                    </Card.Root>
                ))}

            </Grid>

            <Heading size="md">
                Priorità
            </Heading>

            <Grid
                templateColumns={{
                    base: 'repeat(1, minmax(0, 1fr))',
                    sm: 'repeat(3, minmax(0, 1fr))',
                }}
                gap={2}
                width="100%"
            >
                {priorityStats.map((stat) => (
                    <Card.Root key={stat.label} className="dashboard-stat-card">
                        <Card.Body gap={2}>
                            <Text color="fg.muted" fontSize="sm">
                                {stat.label}
                            </Text>

                            <Heading size="lg">
                                {stat.value}
                            </Heading>
                        </Card.Body>
                    </Card.Root>
                ))}
            </Grid>
        </VStack>
    )
}

