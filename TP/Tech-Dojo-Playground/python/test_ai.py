from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error,r2_score

X = [[1],[2],[3]]

Y = [7,9,20]

model = LinearRegression()

model.fit(X,Y)

print(model.coef_,model.intercept_)

print(model.predict([[6]]))
mse = mean_squared_error(Y,y_pred=Y)
print(mse)


def myLR(x) :
    xm = 2
    ym = 12
    a1 = 0
    a2 = 0
    a = 0
    j = 0
    for n1 in range(3):
        a1 += ((Y[j] - ym)*(X[j][0] - xm) )
        a2 += ((X[j][0] - xm) * (X[j][0] - xm)) 
        
        j += 1
    a = a1/a2
    b = ym - a * xm
    
    y = a * x + b
    return y
i = 0
Y1 = []
for n in Y :
    Y1.append(n-myLR(X[i][0]))
    i += 1
    
print(Y1)
MSE = 0
for nb in Y1:
    MSE += (nb)*(nb)
MSE *= 1/3

print(MSE)

mx = ()

print("myLR",myLR(6))

