from rest_framework import viewsets, permissions, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.contrib.auth.models import User
from django_filters.rest_framework import DjangoFilterBackend
from .models import Product, Category, Order, CalculatorSave, SupplierProfile
from .serializers import (
    ProductSerializer,
    CategorySerializer,
    OrderSerializer,
    OrderCreateSerializer,
    CalculatorSaveSerializer,
)


def get_request_user(request):
    if request.user and request.user.is_authenticated:
        return request.user
    user, _ = User.objects.get_or_create(username='guest_user')
    return user


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Category.objects.filter(parent=None)
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'supplier']
    search_fields = ['name', 'description']
    ordering_fields = ['price', 'created_at']

    def get_queryset(self):
        queryset = Product.objects.filter(is_active=True).select_related('category', 'supplier')
        min_price = self.request.query_params.get('min_price')
        max_price = self.request.query_params.get('max_price')
        if min_price is not None:
            try:
                queryset = queryset.filter(price__gte=float(min_price))
            except ValueError:
                pass
        if max_price is not None:
            try:
                queryset = queryset.filter(price__lte=float(max_price))
            except ValueError:
                pass
        return queryset

    @action(detail=False, methods=['get'])
    def my_products(self, request):
        user = get_request_user(request)
        supplier, _ = SupplierProfile.objects.get_or_create(
            user=user,
            defaults={
                'company_name': 'BuildMaster Supply Co.',
                'description': 'Verified construction materials supplier',
                'is_verified': True,
            }
        )
        products = Product.objects.filter(supplier=supplier).select_related('category', 'supplier')
        page = self.paginate_queryset(products)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(products, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        user = get_request_user(self.request)
        supplier, _ = SupplierProfile.objects.get_or_create(
            user=user,
            defaults={
                'company_name': 'BuildMaster Supply Co.',
                'description': 'Verified construction materials supplier',
                'is_verified': True,
            }
        )
        serializer.save(supplier=supplier)


class OrderViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.AllowAny]

    def get_serializer_class(self):
        if self.action == 'create':
            return OrderCreateSerializer
        return OrderSerializer

    def get_queryset(self):
        user = get_request_user(self.request)
        return Order.objects.filter(user=user).prefetch_related('items__product').order_by('-created_at')

    def perform_create(self, serializer):
        user = get_request_user(self.request)
        serializer.save(user=user)


class CalculatorSaveViewSet(viewsets.ModelViewSet):
    serializer_class = CalculatorSaveSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        user = get_request_user(self.request)
        return CalculatorSave.objects.filter(user=user).order_by('-created_at')

    def perform_create(self, serializer):
        user = get_request_user(self.request)
        serializer.save(user=user)
