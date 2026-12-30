using {API_PURCHASEORDER_PROCESS_SRV_0001 as po_api} from './external/API_PURCHASEORDER_PROCESS_SRV_0001';

@agent
@agent.directory: './purchase-order-info-agent'
@agent.connect  : 'none'
@agent.llm      : 'gpt-llm'
@protocol       : [
    {
        kind: 'odata',
        path: '/odata/v4/purchase-order-info-agent'
    },
    {
        kind: 'agent',
        path: '/a2a/purchase-order-info'
    }
]
service PurchaseOrderInfoAgent {

    @readonly
    entity PurchaseOrders     as projection on po_api.A_PurchaseOrder;

    @readonly
    entity PurchaseOrderItems as projection on po_api.A_PurchaseOrderItem;

    type PurchaseOrderItemInfo {
        PurchaseOrderItem         : String(5);
        Material                  : String(40);
        PurchaseOrderItemText     : String(40);
        OrderQuantity             : Decimal(13, 3);
        PurchaseOrderQuantityUnit : String(3);
        NetPriceAmount            : Decimal(11, 2);
        DocumentCurrency          : String(5);
        Plant                     : String(4);
    }

    type PurchaseOrderInfo {
        PurchaseOrder          : String(10);
        PurchaseOrderType      : String;
        Supplier               : String;
        CompanyCode            : String;
        PurchasingOrganization : String;
        PurchasingGroup        : String;
        PurchaseOrderDate      : Date;
        DocumentCurrency       : String;
        TotalOrderedAmount     : Decimal(15, 2);
        items                  : array of PurchaseOrderItemInfo;
    }

    /**
     * Retrieves Purchase Order header and line item details for a given PO ID.
     * Example: getPurchaseOrderInfo(purchaseOrder='4500000001')
     */
    function getPurchaseOrderInfo(purchaseOrder: String) returns PurchaseOrderInfo;
}
