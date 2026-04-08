import { useEffect, useState } from 'react'
import { Col, Row, Card, Statistic, Typography, Spin, DatePicker } from 'antd'
import {
  UserOutlined,
  BankOutlined,
  FileTextOutlined,
  SendOutlined,
  CheckCircleOutlined,
  ArrowUpOutlined,
} from '@ant-design/icons'
import { Line } from '@ant-design/charts'
import dayjs from 'dayjs'
import { dashboardApi, type DashboardKPI, type TrendPoint } from '@/api/dashboard'

const { Title } = Typography
const { RangePicker } = DatePicker

const MOCK_KPI: DashboardKPI = {
  totalUsers: 128450,
  totalCompanies: 3621,
  totalJobs: 8923,
  totalApplications: 54312,
  totalHired: 12834,
  userGrowthRate: 12.5,
  companyGrowthRate: 8.3,
  jobGrowthRate: 15.2,
}

const MOCK_TREND: TrendPoint[] = Array.from({ length: 30 }, (_, i) => {
  const date = dayjs().subtract(29 - i, 'day').format('YYYY-MM-DD')
  return {
    date,
    users: 1200 + Math.floor(Math.random() * 300),
    companies: 40 + Math.floor(Math.random() * 20),
    jobs: 180 + Math.floor(Math.random() * 80),
    applications: 600 + Math.floor(Math.random() * 200),
    hired: 80 + Math.floor(Math.random() * 40),
  }
})

const kpiCards = [
  {
    title: '注册用户数',
    key: 'totalUsers' as keyof DashboardKPI,
    icon: <UserOutlined style={{ fontSize: 24, color: '#1677ff' }} />,
    color: '#e6f4ff',
    growthKey: 'userGrowthRate' as keyof DashboardKPI,
  },
  {
    title: '入驻企业数',
    key: 'totalCompanies' as keyof DashboardKPI,
    icon: <BankOutlined style={{ fontSize: 24, color: '#52c41a' }} />,
    color: '#f6ffed',
    growthKey: 'companyGrowthRate' as keyof DashboardKPI,
  },
  {
    title: '在招职位数',
    key: 'totalJobs' as keyof DashboardKPI,
    icon: <FileTextOutlined style={{ fontSize: 24, color: '#fa8c16' }} />,
    color: '#fff7e6',
    growthKey: 'jobGrowthRate' as keyof DashboardKPI,
  },
  {
    title: '累计投递数',
    key: 'totalApplications' as keyof DashboardKPI,
    icon: <SendOutlined style={{ fontSize: 24, color: '#722ed1' }} />,
    color: '#f9f0ff',
    growthKey: null,
  },
  {
    title: '累计雇佣数',
    key: 'totalHired' as keyof DashboardKPI,
    icon: <CheckCircleOutlined style={{ fontSize: 24, color: '#eb2f96' }} />,
    color: '#fff0f6',
    growthKey: null,
  },
]

export default function DashboardPage() {
  const [kpi, setKpi] = useState<DashboardKPI | null>(null)
  const [trend, setTrend] = useState<TrendPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().subtract(29, 'day'),
    dayjs(),
  ])

  useEffect(() => {
    loadData()
  }, [dateRange])

  const loadData = async () => {
    setLoading(true)
    try {
      const [kpiData, trendData] = await Promise.all([
        dashboardApi.getKPI(),
        dashboardApi.getTrend({
          startDate: dateRange[0].format('YYYY-MM-DD'),
          endDate: dateRange[1].format('YYYY-MM-DD'),
        }),
      ])
      setKpi(kpiData)
      setTrend(trendData)
    } catch {
      // Use mock data when API is not available
      setKpi(MOCK_KPI)
      setTrend(MOCK_TREND)
    } finally {
      setLoading(false)
    }
  }

  // Flatten trend data for chart
  const chartData = trend.flatMap((point) => [
    { date: point.date, value: point.users, metric: '新增用户' },
    { date: point.date, value: point.applications, metric: '投递量' },
    { date: point.date, value: point.hired, metric: '雇佣数' },
  ])

  const lineConfig = {
    data: chartData,
    xField: 'date',
    yField: 'value',
    colorField: 'metric',
    smooth: true,
    height: 320,
    legend: { position: 'top-right' as const },
    tooltip: { showMarkers: true },
  }

  return (
    <div style={{ padding: 24 }}>
      <Title level={4} style={{ marginBottom: 24 }}>数据概览</Title>

      <Spin spinning={loading}>
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          {kpiCards.map((card) => (
            <Col key={card.key} xs={24} sm={12} md={8} lg={8} xl={4} style={{ flex: '1 1 180px' }}>
              <Card
                style={{ borderRadius: 8, background: card.color, border: 'none' }}
                bodyStyle={{ padding: '20px 24px' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>{card.title}</div>
                    <Statistic
                      value={kpi?.[card.key] as number ?? 0}
                      valueStyle={{ fontSize: 24, fontWeight: 700 }}
                    />
                    {card.growthKey && kpi && (
                      <div style={{ marginTop: 8, fontSize: 12, color: '#52c41a' }}>
                        <ArrowUpOutlined />
                        {` ${kpi[card.growthKey]}% 较上月`}
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      background: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {card.icon}
                  </div>
                </div>
              </Card>
            </Col>
          ))}
        </Row>

        <Card
          title="趋势分析"
          extra={
            <RangePicker
              value={dateRange}
              onChange={(dates) => {
                if (dates?.[0] && dates?.[1]) {
                  setDateRange([dates[0], dates[1]])
                }
              }}
              disabledDate={(d) => d.isAfter(dayjs())}
              presets={[
                { label: '近7天', value: [dayjs().subtract(6, 'day'), dayjs()] },
                { label: '近30天', value: [dayjs().subtract(29, 'day'), dayjs()] },
                { label: '近90天', value: [dayjs().subtract(89, 'day'), dayjs()] },
              ]}
            />
          }
          style={{ borderRadius: 8 }}
        >
          {chartData.length > 0 ? (
            <Line {...lineConfig} />
          ) : (
            <div style={{ height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
              暂无趋势数据
            </div>
          )}
        </Card>
      </Spin>
    </div>
  )
}
