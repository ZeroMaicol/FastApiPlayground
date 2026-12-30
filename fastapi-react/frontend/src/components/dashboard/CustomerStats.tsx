import { Card, Heading, Text } from '@chakra-ui/react'

import type { CustomerStats as CustomerStatsType } from '../../services/dashboardService'


interface Props {
    stats: CustomerStatsType
}


export default function CustomerStats({ stats }: Props) {
    return (
        <Card.Root className="dashboard-stat-card">
            <Card.Body gap={1}>
                <Text color="fg.muted" fontSize="xs">
                    Totali
                </Text>

                <Heading size="lg">
                    {stats.total}
                </Heading>
            </Card.Body>
        </Card.Root>
    )
}