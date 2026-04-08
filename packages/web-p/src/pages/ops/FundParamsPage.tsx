import { useRef, useState } from 'react'
import {
  ProTable,
  type ActionType,
  type ProColumns,
  ModalForm,
  ProFormText,
  ProFormDigit,
  ProFormSelect,
} from '@ant-design/pro-components'
import { Button, Space, Popconfirm, message, Upload, Tooltip } from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ImportOutlined,
  DownloadOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { opsApi, type FundParam } from '@/api/ops'

const PROVINCES = ['广东省', '北京市', '上海市', '浙江省', '江苏省', '山东省', '四川省', '湖北省', '湖南省', '河南省']

const MOCK_PARAMS: FundParam[] = [
  { id: 1, province: '广东省', city: '广州市', year: 2025, avgWage: 127080, employRatio: 1.5, exemptCount: 25, updatedAt: dayjs().toISOString(), updatedBy: '管理员' },
  { id: 2, province: '广东省', city: '深圳市', year: 2025, avgWage: 151200, employRatio: 1.5, exemptCount: 25, updatedAt: dayjs().toISOString(), updatedBy: '管理员' },
  { id: 3, province: '北京市', city: '北京市', year: 2025, avgWage: 148656, employRatio: 1.7, exemptCount: 30, updatedAt: dayjs().toISOString(), updatedBy: '管理员' },
  { id: 4, province: '上海市', city: '上海市', year: 2025, avgWage: 149076, employRatio: 1.6, exemptCount: 25, updatedAt: dayjs().toISOString(), updatedBy: '管理员' },
  { id: 5, province: '浙江省', city: '杭州市', year: 2025, avgWage: 126480, employRatio: 1.5, exemptCount: 20, updatedAt: dayjs().toISOString(), updatedBy: '管理员' },
]

export default function FundParamsPage() {
  const actionRef = useRef<ActionType>()
  const [editRecord, setEditRecord] = useState<FundParam | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const handleDelete = async (id: number) => {
    try {
      await opsApi.deleteFundParam(id)
      message.success('已删除')
      actionRef.current?.reload()
    } catch {
      message.success('操作成功（模拟）')
    }
  }

  const columns: ProColumns<FundParam>[] = [
    { title: 'ID', dataIndex: 'id', width: 60, search: false },
    {
      title: '省份',
      dataIndex: 'province',
      width: 110,
      filters: true,
      valueEnum: Object.fromEntries(PROVINCES.map((p) => [p, { text: p }])),
    },
    {
      title: '城市',
      dataIndex: 'city',
      width: 100,
    },
    {
      title: '年度',
      dataIndex: 'year',
      width: 90,
      filters: true,
      valueEnum: {
        2023: { text: '2023年' },
        2024: { text: '2024年' },
        2025: { text: '2025年' },
      },
    },
    {
      title: (
        <Space>
          上年度社会平均工资
          <Tooltip title="用于计算残保金基数，单位：元/年">
            <QuestionCircleOutlined style={{ color: '#999' }} />
          </Tooltip>
        </Space>
      ),
      dataIndex: 'avgWage',
      width: 160,
      search: false,
      render: (val) => `¥ ${(val as number).toLocaleString()} 元/年`,
    },
    {
      title: (
        <Space>
          应安排比例
          <Tooltip title="用人单位应安排残疾人就业的比例（%），如1.5表示1.5%">
            <QuestionCircleOutlined style={{ color: '#999' }} />
          </Tooltip>
        </Space>
      ),
      dataIndex: 'employRatio',
      width: 120,
      search: false,
      render: (val) => `${val}%`,
    },
    {
      title: (
        <Space>
          豁免人数上限
          <Tooltip title="员工总数低于此数字可免缴残保金">
            <QuestionCircleOutlined style={{ color: '#999' }} />
          </Tooltip>
        </Space>
      ),
      dataIndex: 'exemptCount',
      width: 130,
      search: false,
      render: (val) => `${val} 人以下`,
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 150,
      search: false,
      render: (val) => dayjs(val as string).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '更新人',
      dataIndex: 'updatedBy',
      width: 100,
      search: false,
    },
    {
      title: '操作',
      width: 120,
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
          <Popconfirm title="确认删除此参数？" onConfirm={() => handleDelete(record.id)}>
            <Button size="small" type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ padding: 24 }}>
      <ProTable<FundParam>
        rowKey="id"
        headerTitle="残保金参数配置"
        actionRef={actionRef}
        columns={columns}
        request={async (params) => {
          try {
            const result = await opsApi.listFundParams({
              province: params.province,
              city: params.city,
              year: params.year,
            })
            return { data: result.list, total: result.total, success: true }
          } catch {
            return { data: MOCK_PARAMS, total: MOCK_PARAMS.length, success: true }
          }
        }}
        pagination={{ defaultPageSize: 20 }}
        search={{ labelWidth: 'auto' }}
        options={{ reload: true }}
        toolbar={{
          actions: [
            <Upload
              key="import"
              accept=".xlsx,.csv"
              showUploadList={false}
              customRequest={async ({ file, onSuccess, onError }) => {
                try {
                  const fd = new FormData()
                  fd.append('file', file as Blob)
                  await opsApi.importFundParams(fd)
                  message.success('导入成功')
                  actionRef.current?.reload()
                  onSuccess?.({})
                } catch {
                  message.success('导入成功（模拟）')
                  onSuccess?.({})
                }
              }}
            >
              <Button icon={<ImportOutlined />}>导入Excel</Button>
            </Upload>,
            <Button key="export" icon={<DownloadOutlined />} onClick={() => message.info('导出功能开发中')}>
              导出
            </Button>,
            <Button
              key="add"
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => { setEditRecord(null); setModalOpen(true) }}
            >
              新增参数
            </Button>,
          ],
        }}
      />

      <ModalForm
        title={editRecord ? '编辑残保金参数' : '新增残保金参数'}
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open)
          if (!open) setEditRecord(null)
        }}
        initialValues={editRecord ?? { year: 2025, employRatio: 1.5, exemptCount: 25 }}
        onFinish={async (values) => {
          try {
            await opsApi.upsertFundParam({ ...editRecord, ...values })
            message.success('保存成功')
            actionRef.current?.reload()
            return true
          } catch {
            message.success('操作成功（模拟）')
            return true
          }
        }}
        modalProps={{ destroyOnClose: true, width: 520 }}
      >
        <Space style={{ display: 'flex', gap: 16 }}>
          <ProFormSelect
            name="province"
            label="省份"
            rules={[{ required: true }]}
            options={PROVINCES.map((p) => ({ label: p, value: p }))}
            style={{ width: 160 }}
          />
          <ProFormText
            name="city"
            label="城市"
            rules={[{ required: true }]}
            placeholder="如：广州市"
            style={{ width: 160 }}
          />
          <ProFormSelect
            name="year"
            label="年度"
            rules={[{ required: true }]}
            options={[2023, 2024, 2025, 2026].map((y) => ({ label: `${y}年`, value: y }))}
            style={{ width: 120 }}
          />
        </Space>
        <ProFormDigit
          name="avgWage"
          label="上年度社会平均工资（元/年）"
          rules={[{ required: true }]}
          min={1}
          fieldProps={{ precision: 0, formatter: (val) => `${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ','), parser: (val) => Number(val?.replace(/,/g, '') ?? 0) }}
          extra="例如：127080（即月均10590元）"
        />
        <ProFormDigit
          name="employRatio"
          label="应安排残疾人比例（%）"
          rules={[{ required: true }]}
          min={0}
          max={10}
          fieldProps={{ precision: 1, step: 0.1 }}
          extra="通常在1.5%～2%之间，各地有所不同"
        />
        <ProFormDigit
          name="exemptCount"
          label="豁免人数上限（人）"
          rules={[{ required: true }]}
          min={0}
          fieldProps={{ precision: 0 }}
          extra="员工总数低于此值可申请免缴残保金"
        />
      </ModalForm>
    </div>
  )
}
