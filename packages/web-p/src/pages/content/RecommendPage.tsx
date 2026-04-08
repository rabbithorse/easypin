import { useState } from 'react'
import { Card, Form, Switch, InputNumber, Select, Button, message, Divider, Typography, Space, Tag, Row, Col } from 'antd'
import { SaveOutlined, ReloadOutlined } from '@ant-design/icons'

const { Title, Text } = Typography

interface RecommendConfig {
  enablePersonalized: boolean
  enableHotJobs: boolean
  enableNearbyJobs: boolean
  hotJobsCount: number
  nearbyRadiusKm: number
  disabilityMatchWeight: number
  salaryMatchWeight: number
  locationMatchWeight: number
  experienceMatchWeight: number
  refreshIntervalMinutes: number
  maxJobsPerUser: number
  excludeApplied: boolean
  excludeViewed: boolean
  targetGroups: string[]
}

const DEFAULT_CONFIG: RecommendConfig = {
  enablePersonalized: true,
  enableHotJobs: true,
  enableNearbyJobs: true,
  hotJobsCount: 10,
  nearbyRadiusKm: 50,
  disabilityMatchWeight: 40,
  salaryMatchWeight: 25,
  locationMatchWeight: 20,
  experienceMatchWeight: 15,
  refreshIntervalMinutes: 60,
  maxJobsPerUser: 50,
  excludeApplied: true,
  excludeViewed: false,
  targetGroups: ['all'],
}

export default function RecommendPage() {
  const [form] = Form.useForm()
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    try {
      const values = await form.validateFields()
      setSaving(true)
      // await configApi.saveRecommendConfig(values)
      await new Promise((resolve) => setTimeout(resolve, 800))
      message.success('推荐策略配置已保存')
    } catch {
      message.error('保存失败，请检查输入')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>推荐策略配置</Title>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => form.resetFields()}>重置</Button>
          <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={handleSave}>
            保存配置
          </Button>
        </Space>
      </div>

      <Form form={form} initialValues={DEFAULT_CONFIG} layout="vertical">
        <Row gutter={[16, 0]}>
          <Col span={12}>
            <Card title="推荐开关" style={{ marginBottom: 16 }}>
              <Form.Item name="enablePersonalized" label="个性化推荐" valuePropName="checked">
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
              <Form.Item name="enableHotJobs" label="热门职位推荐" valuePropName="checked">
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
              <Form.Item name="enableNearbyJobs" label="附近职位推荐" valuePropName="checked">
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Card>

            <Card title="过滤规则">
              <Form.Item name="excludeApplied" label="排除已投递职位" valuePropName="checked">
                <Switch checkedChildren="是" unCheckedChildren="否" />
              </Form.Item>
              <Form.Item name="excludeViewed" label="排除已浏览职位" valuePropName="checked">
                <Switch checkedChildren="是" unCheckedChildren="否" />
              </Form.Item>
              <Form.Item name="targetGroups" label="目标用户群">
                <Select
                  mode="multiple"
                  options={[
                    { label: '全部用户', value: 'all' },
                    { label: '肢体残疾', value: 'limb' },
                    { label: '听力残疾', value: 'hearing' },
                    { label: '视力残疾', value: 'vision' },
                    { label: '智力残疾', value: 'intellectual' },
                    { label: '未认证用户', value: 'unverified' },
                  ]}
                />
              </Form.Item>
            </Card>
          </Col>

          <Col span={12}>
            <Card title="权重配置" style={{ marginBottom: 16 }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
                各维度匹配权重之和应为100，系统将自动归一化处理
              </Text>
              <Form.Item
                name="disabilityMatchWeight"
                label={<Space>残疾类型匹配权重 <Tag color="red">最重要</Tag></Space>}
                rules={[{ required: true }, { type: 'number', min: 0, max: 100 }]}
              >
                <InputNumber addonAfter="%" min={0} max={100} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                name="salaryMatchWeight"
                label="薪资匹配权重"
                rules={[{ required: true }, { type: 'number', min: 0, max: 100 }]}
              >
                <InputNumber addonAfter="%" min={0} max={100} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                name="locationMatchWeight"
                label="地理位置权重"
                rules={[{ required: true }, { type: 'number', min: 0, max: 100 }]}
              >
                <InputNumber addonAfter="%" min={0} max={100} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                name="experienceMatchWeight"
                label="工作经验权重"
                rules={[{ required: true }, { type: 'number', min: 0, max: 100 }]}
              >
                <InputNumber addonAfter="%" min={0} max={100} style={{ width: '100%' }} />
              </Form.Item>
            </Card>

            <Card title="参数配置">
              <Form.Item name="hotJobsCount" label="热门职位展示数量">
                <InputNumber min={1} max={50} style={{ width: '100%' }} addonAfter="条" />
              </Form.Item>
              <Form.Item name="nearbyRadiusKm" label="附近职位搜索半径">
                <InputNumber min={1} max={500} style={{ width: '100%' }} addonAfter="公里" />
              </Form.Item>
              <Form.Item name="refreshIntervalMinutes" label="推荐列表刷新频率">
                <InputNumber min={10} max={1440} style={{ width: '100%' }} addonAfter="分钟" />
              </Form.Item>
              <Form.Item name="maxJobsPerUser" label="每用户最大推荐数量">
                <InputNumber min={10} max={200} style={{ width: '100%' }} addonAfter="条" />
              </Form.Item>
            </Card>
          </Col>
        </Row>
      </Form>
    </div>
  )
}
