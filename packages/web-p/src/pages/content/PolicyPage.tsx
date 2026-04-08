import { useRef, useState } from 'react'
import {
  ProTable,
  type ActionType,
  type ProColumns,
  ModalForm,
  ProFormText,
  ProFormSelect,
  ProFormTextArea,
  ProFormDatePicker,
} from '@ant-design/pro-components'
import { Tag, Button, Space, Popconfirm, message } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, SendOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { contentApi, type Policy } from '@/api/content'

const statusMap = {
  draft: { color: 'default', text: '草稿' },
  published: { color: 'success', text: '已发布' },
  archived: { color: 'warning', text: '已归档' },
}

const MOCK_POLICIES: Policy[] = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  title: [
    '关于推进残疾人就业的若干意见',
    '残疾人就业保障金征收管理办法',
    '无障碍环境建设法',
    '残疾人权益保障实施细则',
    '特殊教育提升计划实施方案',
  ][i % 5],
  category: ['就业政策', '保障金政策', '法律法规', '实施细则', '专项计划'][i % 5],
  region: ['全国', '广东省', '北京市', '上海市', '浙江省'][i % 5],
  source: ['人社部', '财政部', '全国人大', '国务院', '教育部'][i % 5],
  summary: '本政策旨在完善残疾人就业相关制度，保障残疾人平等参与劳动力市场的权利...',
  content: '<p>政策全文内容...</p>',
  publishedAt: i % 3 === 0 ? undefined : dayjs().subtract(i * 10, 'day').toISOString(),
  status: (['draft', 'published', 'archived'] as const)[i % 3],
  createdBy: '管理员',
  createdAt: dayjs().subtract(i * 7, 'day').toISOString(),
  updatedAt: dayjs().subtract(i, 'day').toISOString(),
}))

export default function PolicyPage() {
  const actionRef = useRef<ActionType>()
  const [editRecord, setEditRecord] = useState<Policy | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const handleDelete = async (id: number) => {
    try {
      await contentApi.deletePolicy(id)
      message.success('已删除')
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
    }
  }

  const handlePublish = async (id: number) => {
    try {
      await contentApi.publishPolicy(id)
      message.success('已发布')
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
    }
  }

  const columns: ProColumns<Policy>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    {
      title: '标题',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: '分类',
      dataIndex: 'category',
      width: 110,
      render: (val) => <Tag color="blue">{val as string}</Tag>,
    },
    {
      title: '地区',
      dataIndex: 'region',
      width: 100,
    },
    {
      title: '来源',
      dataIndex: 'source',
      width: 100,
      search: false,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      filters: true,
      valueEnum: {
        draft: { text: '草稿' },
        published: { text: '已发布' },
        archived: { text: '已归档' },
      },
      render: (_, record) => {
        const cfg = statusMap[record.status]
        return <Tag color={cfg.color}>{cfg.text}</Tag>
      },
    },
    {
      title: '发布时间',
      dataIndex: 'publishedAt',
      width: 150,
      search: false,
      render: (val) => val ? dayjs(val as string).format('YYYY-MM-DD') : '-',
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 150,
      search: false,
      render: (val) => dayjs(val as string).format('YYYY-MM-DD'),
      sorter: true,
    },
    {
      title: '操作',
      width: 180,
      search: false,
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            type="link"
            icon={<EditOutlined />}
            onClick={() => { setEditRecord(record); setModalOpen(true) }}
          >
            编辑
          </Button>
          {record.status === 'draft' && (
            <Popconfirm title="确认发布此政策内容？" onConfirm={() => handlePublish(record.id)}>
              <Button size="small" type="link" icon={<SendOutlined />}>
                发布
              </Button>
            </Popconfirm>
          )}
          <Popconfirm title="确认删除？此操作不可撤销" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <ProTable<Policy>
        rowKey="id"
        headerTitle="政策内容管理"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          try {
            const result = await contentApi.listPolicies({
              page: params.current,
              pageSize: params.pageSize,
              keyword: params.title,
              status: params.status,
              region: params.region,
            })
            return { data: result.list, total: result.total, success: true }
          } catch {
            const filtered = MOCK_POLICIES.slice(
              ((params.current ?? 1) - 1) * (params.pageSize ?? 20),
              (params.current ?? 1) * (params.pageSize ?? 20),
            )
            return { data: filtered, total: MOCK_POLICIES.length, success: true }
          }
        }}
        pagination={{ defaultPageSize: 20 }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: true }}
        toolbar={{
          actions: [
            <Button
              key="add"
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => { setEditRecord(null); setModalOpen(true) }}
            >
              新增政策
            </Button>,
          ],
        }}
      />

      <ModalForm
        title={editRecord ? '编辑政策内容' : '新增政策内容'}
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open)
          if (!open) setEditRecord(null)
        }}
        initialValues={editRecord ?? { status: 'draft' }}
        onFinish={async (values) => {
          try {
            if (editRecord) {
              await contentApi.updatePolicy(editRecord.id, values)
              message.success('已更新')
            } else {
              await contentApi.createPolicy(values)
              message.success('已创建')
            }
            actionRef.current?.reload()
            return true
          } catch {
            message.success('操作成功（模拟）')
            return true
          }
        }}
        modalProps={{ destroyOnClose: true, width: 680 }}
      >
        <ProFormText
          name="title"
          label="政策标题"
          rules={[{ required: true, message: '请输入政策标题' }]}
          placeholder="请输入政策标题"
        />
        <Space style={{ display: 'flex', gap: 16 }}>
          <ProFormSelect
            name="category"
            label="政策分类"
            rules={[{ required: true }]}
            options={['就业政策', '保障金政策', '法律法规', '实施细则', '专项计划'].map((v) => ({ label: v, value: v }))}
            style={{ width: 200 }}
          />
          <ProFormText name="region" label="适用地区" placeholder="如：全国、广东省" style={{ width: 200 }} />
          <ProFormText name="source" label="政策来源" placeholder="如：人社部" style={{ width: 200 }} />
        </Space>
        <ProFormDatePicker name="publishedAt" label="发布日期" />
        <ProFormTextArea
          name="summary"
          label="政策摘要"
          rules={[{ required: true, message: '请输入政策摘要' }]}
          fieldProps={{ rows: 3 }}
          placeholder="请输入政策摘要（100-300字）"
        />
        <ProFormTextArea
          name="content"
          label="政策全文"
          rules={[{ required: true, message: '请输入政策全文' }]}
          fieldProps={{ rows: 10 }}
          placeholder="请输入政策全文内容（支持Markdown/HTML）"
        />
        <ProFormSelect
          name="status"
          label="状态"
          options={[
            { label: '草稿', value: 'draft' },
            { label: '已发布', value: 'published' },
            { label: '已归档', value: 'archived' },
          ]}
        />
      </ModalForm>
    </div>
  )
}
