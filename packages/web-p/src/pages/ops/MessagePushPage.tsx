import { useRef, useState } from 'react'
import {
  ProTable,
  type ActionType,
  type ProColumns,
  ModalForm,
  ProFormText,
  ProFormTextArea,
  ProFormSelect,
  ProFormDateTimePicker,
} from '@ant-design/pro-components'
import { Tag, Button, Space, Popconfirm, message, Badge, Descriptions, Drawer } from 'antd'
import { PlusOutlined, SendOutlined, StopOutlined, EyeOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { opsApi, type MessageTask } from '@/api/ops'

const statusConfig: Record<MessageTask['status'], { color: string; text: string; badgeStatus: 'processing' | 'success' | 'error' | 'warning' | 'default' }> = {
  draft: { color: 'default', text: '草稿', badgeStatus: 'default' },
  scheduled: { color: 'blue', text: '已排期', badgeStatus: 'processing' },
  sending: { color: 'processing', text: '发送中', badgeStatus: 'processing' },
  sent: { color: 'success', text: '已发送', badgeStatus: 'success' },
  failed: { color: 'error', text: '发送失败', badgeStatus: 'error' },
}

const typeMap = {
  notification: { color: 'blue', text: '推送通知' },
  sms: { color: 'green', text: '短信' },
  email: { color: 'purple', text: '邮件' },
  in_app: { color: 'orange', text: '站内信' },
}

const audienceMap = {
  all: '全部用户',
  c_users: 'C端求职者',
  b_users: 'B端企业',
  custom: '自定义',
}

const MOCK_TASKS: MessageTask[] = [
  {
    id: 1,
    title: '新功能上线通知',
    content: '亲爱的用户，EasyPin全新残保金计算器已上线！立即体验...',
    type: 'notification',
    audience: 'all',
    status: 'sent',
    totalCount: 125000,
    sentCount: 124800,
    failedCount: 200,
    createdAt: dayjs().subtract(3, 'day').toISOString(),
    createdBy: '运营小李',
  },
  {
    id: 2,
    title: '企业资质即将到期提醒',
    content: '您的企业营业执照将在30天后到期，请及时更新。',
    type: 'sms',
    audience: 'b_users',
    scheduledAt: dayjs().add(1, 'day').toISOString(),
    status: 'scheduled',
    totalCount: 3621,
    sentCount: 0,
    failedCount: 0,
    createdAt: dayjs().subtract(1, 'hour').toISOString(),
    createdBy: '管理员',
  },
  {
    id: 3,
    title: '春季招聘季活动通知',
    content: '春招正当时！100+家企业专为残障人士提供岗位，快来看看吧！',
    type: 'in_app',
    audience: 'c_users',
    status: 'draft',
    totalCount: 0,
    sentCount: 0,
    failedCount: 0,
    createdAt: dayjs().toISOString(),
    createdBy: '运营小张',
  },
]

export default function MessagePushPage() {
  const actionRef = useRef<ActionType>()
  const [detailTask, setDetailTask] = useState<MessageTask | null>(null)
  const [createModalOpen, setCreateModalOpen] = useState(false)

  const handleSend = async (id: number) => {
    try {
      await opsApi.sendMessage(id)
      message.success('推送任务已启动')
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
    }
  }

  const handleCancel = async (id: number) => {
    try {
      await opsApi.cancelMessage(id)
      message.success('已取消推送')
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
    }
  }

  const columns: ProColumns<MessageTask>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    {
      title: '任务标题',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: '推送类型',
      dataIndex: 'type',
      width: 110,
      filters: true,
      valueEnum: {
        notification: { text: '推送通知' },
        sms: { text: '短信' },
        email: { text: '邮件' },
        in_app: { text: '站内信' },
      },
      render: (_, record) => {
        const cfg = typeMap[record.type]
        return <Tag color={cfg.color}>{cfg.text}</Tag>
      },
    },
    {
      title: '受众',
      dataIndex: 'audience',
      width: 110,
      render: (_, record) => audienceMap[record.audience],
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      filters: true,
      valueEnum: {
        draft: { text: '草稿' },
        scheduled: { text: '已排期' },
        sending: { text: '发送中' },
        sent: { text: '已发送' },
        failed: { text: '发送失败' },
      },
      render: (_, record) => {
        const cfg = statusConfig[record.status]
        return <Badge status={cfg.badgeStatus} text={cfg.text} />
      },
    },
    {
      title: '发送进度',
      search: false,
      width: 160,
      render: (_, record) => {
        if (record.status === 'draft' || record.status === 'scheduled') return '-'
        return (
          <span>
            {record.sentCount.toLocaleString()} / {record.totalCount.toLocaleString()}
            {record.failedCount > 0 && (
              <span style={{ color: '#ff4d4f', marginLeft: 4 }}>
                (失败 {record.failedCount})
              </span>
            )}
          </span>
        )
      },
    },
    {
      title: '排期时间',
      dataIndex: 'scheduledAt',
      width: 150,
      search: false,
      render: (val) => val ? dayjs(val as string).format('YYYY-MM-DD HH:mm') : '立即发送',
    },
    {
      title: '创建人',
      dataIndex: 'createdBy',
      width: 100,
      search: false,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 150,
      search: false,
      render: (val) => dayjs(val as string).format('YYYY-MM-DD HH:mm'),
      sorter: true,
    },
    {
      title: '操作',
      width: 160,
      search: false,
      render: (_, record) => (
        <Space>
          <Button size="small" type="link" icon={<EyeOutlined />} onClick={() => setDetailTask(record)}>
            详情
          </Button>
          {(record.status === 'draft') && (
            <Popconfirm title="确认立即发送此推送任务？" onConfirm={() => handleSend(record.id)}>
              <Button size="small" type="link" icon={<SendOutlined />}>发送</Button>
            </Popconfirm>
          )}
          {record.status === 'scheduled' && (
            <Popconfirm title="确认取消此推送任务？" onConfirm={() => handleCancel(record.id)}>
              <Button size="small" type="link" danger icon={<StopOutlined />}>取消</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <ProTable<MessageTask>
        rowKey="id"
        headerTitle="消息推送管理"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          try {
            const result = await opsApi.listMessages({
              page: params.current,
              pageSize: params.pageSize,
              status: params.status,
              type: params.type,
            })
            return { data: result.list, total: result.total, success: true }
          } catch {
            return { data: MOCK_TASKS, total: MOCK_TASKS.length, success: true }
          }
        }}
        pagination={{ defaultPageSize: 20 }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: true }}
        toolbar={{
          actions: [
            <Button
              key="create"
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateModalOpen(true)}
            >
              创建推送任务
            </Button>,
          ],
        }}
      />

      {/* Create Modal */}
      <ModalForm
        title="创建推送任务"
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onFinish={async (values) => {
          try {
            await opsApi.createMessage(values)
            message.success('推送任务已创建')
            actionRef.current?.reload()
            return true
          } catch {
            message.success('操作成功（模拟）')
            return true
          }
        }}
        modalProps={{ destroyOnClose: true, width: 600 }}
      >
        <ProFormText
          name="title"
          label="任务标题"
          rules={[{ required: true, message: '请输入任务标题' }]}
          placeholder="内部管理用标题"
        />
        <Space style={{ display: 'flex', gap: 16 }}>
          <ProFormSelect
            name="type"
            label="推送类型"
            rules={[{ required: true }]}
            options={[
              { label: '推送通知', value: 'notification' },
              { label: '短信', value: 'sms' },
              { label: '邮件', value: 'email' },
              { label: '站内信', value: 'in_app' },
            ]}
            style={{ width: 160 }}
          />
          <ProFormSelect
            name="audience"
            label="目标受众"
            rules={[{ required: true }]}
            options={[
              { label: '全部用户', value: 'all' },
              { label: 'C端求职者', value: 'c_users' },
              { label: 'B端企业', value: 'b_users' },
              { label: '自定义', value: 'custom' },
            ]}
            style={{ width: 160 }}
          />
        </Space>
        <ProFormText
          name="subject"
          label="推送标题（用户可见）"
          rules={[{ required: true }]}
          placeholder="用户收到的消息标题"
        />
        <ProFormTextArea
          name="content"
          label="推送内容"
          rules={[{ required: true, message: '请输入推送内容' }]}
          fieldProps={{ rows: 5, showCount: true, maxLength: 500 }}
          placeholder="请输入推送内容，短信建议不超过140字"
        />
        <ProFormDateTimePicker
          name="scheduledAt"
          label="排期发送时间"
          extra="不填则创建后手动发送"
          fieldProps={{
            disabledDate: (d) => d.isBefore(dayjs(), 'day'),
          }}
        />
      </ModalForm>

      {/* Detail Drawer */}
      <Drawer
        title="推送任务详情"
        open={!!detailTask}
        onClose={() => setDetailTask(null)}
        width={480}
      >
        {detailTask && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="任务标题">{detailTask.title}</Descriptions.Item>
            <Descriptions.Item label="推送类型">
              <Tag color={typeMap[detailTask.type].color}>{typeMap[detailTask.type].text}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="目标受众">{audienceMap[detailTask.audience]}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Badge status={statusConfig[detailTask.status].badgeStatus} text={statusConfig[detailTask.status].text} />
            </Descriptions.Item>
            <Descriptions.Item label="推送内容">
              <div style={{ whiteSpace: 'pre-wrap' }}>{detailTask.content}</div>
            </Descriptions.Item>
            {detailTask.scheduledAt && (
              <Descriptions.Item label="排期时间">
                {dayjs(detailTask.scheduledAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            )}
            <Descriptions.Item label="总计人数">{detailTask.totalCount.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="成功数">{detailTask.sentCount.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="失败数">
              <span style={{ color: detailTask.failedCount > 0 ? '#ff4d4f' : undefined }}>
                {detailTask.failedCount.toLocaleString()}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="创建人">{detailTask.createdBy}</Descriptions.Item>
            <Descriptions.Item label="创建时间">{dayjs(detailTask.createdAt).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  )
}
